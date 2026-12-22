import mongoose from 'mongoose';
import {
  ACTIVE_REGISTRATION_STATUSES,
  Event,
  IUser,
  Registration,
  Team,
  TeamMember,
  WaitlistEntry,
} from '../models';
import { generateRegistrationCode } from '../utils/crypto';
import { BadRequestError, ConflictError, ForbiddenError, NotFoundError } from '../utils/errors';
import { validateAndNormalizeFormResponses } from '../utils/formValidator';
import { buildPaginationMeta, parsePagination } from '../utils/pagination';
import { withTransaction } from '../utils/transaction';
import { recordAudit } from './audit.service';
import { createBulkNotifications, createNotification } from './notification.service';
import { issueQRPassForRegistration, revokeQRPassForRegistration } from './qr.service';
import {
  expireStaleOffers,
  getTeamMemberUserIds,
  offerSeatsToNextWaitlisted,
  syncEventFullStatus,
} from './waitlist.service';

export async function registerForEvent(
  eventId: string,
  input: { teamId?: string; notes?: string; formResponses?: Record<string, unknown> },
  actor: IUser
) {
  // Ensure stale offers release capacity before computing seat availability
  await expireStaleOffers(eventId);

  return withTransaction(async (session) => {
    const event = await Event.findById(eventId).session(session);
    if (!event) throw new NotFoundError('Event not found');

    if (!['registration_open', 'full'].includes(event.status)) {
      throw new BadRequestError(
        `Registration is not open for this event (status: ${event.status}).`,
        'REGISTRATION_CLOSED'
      );
    }

    const now = new Date();
    if (now < event.regOpensAt || now > event.regClosesAt) {
      throw new BadRequestError(
        'Registration window is currently closed.',
        'REGISTRATION_WINDOW_CLOSED'
      );
    }

    let teamId: mongoose.Types.ObjectId | null = null;
    let seatCount = 1;
    let teamMemberIds: string[] = [String(actor._id)];

    if (event.participationType === 'individual') {
      const dup = await Registration.findOne({
        eventId: event._id,
        participantId: actor._id,
        status: { $in: ACTIVE_REGISTRATION_STATUSES },
      }).session(session);
      if (dup) {
        throw new ConflictError('You are already registered or waitlisted for this event.', 'ALREADY_REGISTERED');
      }
      seatCount = 1;
    } else {
      if (!input.teamId || !mongoose.isValidObjectId(input.teamId)) {
        throw new BadRequestError('A valid teamId is required for team-based events.');
      }
      const team = await Team.findOne({ _id: input.teamId, eventId: event._id }).session(session);
      if (!team || team.status === 'disbanded') {
        throw new NotFoundError('Team not found for this event.');
      }
      if (!team.leaderId.equals(actor._id)) {
        throw new ForbiddenError('Only the team leader can submit the team registration.');
      }

      const dupTeam = await Registration.findOne({
        eventId: event._id,
        teamId: team._id,
        status: { $in: ACTIVE_REGISTRATION_STATUSES },
      }).session(session);
      if (dupTeam) {
        throw new ConflictError('This team is already registered or waitlisted for this event.', 'ALREADY_REGISTERED');
      }

      const activeMembers = await TeamMember.find({
        teamId: team._id,
        status: 'active',
      }).session(session);

      if (activeMembers.length < event.minTeamSize || activeMembers.length > event.maxTeamSize) {
        throw new BadRequestError(
          `Team size must be between ${event.minTeamSize} and ${event.maxTeamSize} members (currently ${activeMembers.length}).`,
          'INVALID_TEAM_SIZE'
        );
      }

      teamId = team._id;
      teamMemberIds = activeMembers.map((m) => String(m.userId));
      seatCount = event.capacityUnit === 'TEAM' ? 1 : activeMembers.length;

      team.isLocked = true;
      team.status = 'registered';
      await team.save({ session });
    }

    // Check if there is an existing waitlist entry blocking direct jump-ahead
    const activeWaitingCount = await WaitlistEntry.countDocuments({
      eventId: event._id,
      status: 'waiting',
    }).session(session);

    // Atomic conditional capacity claim inside the replica-set transaction
    let claimedConfirmed = false;
    if (activeWaitingCount === 0) {
      const updatedEvent = await Event.findOneAndUpdate(
        {
          _id: event._id,
          $expr: {
            $lte: [
              { $add: ['$confirmedSeats', '$heldSeats', seatCount] },
              '$maxCapacity',
            ],
          },
        },
        { $inc: { confirmedSeats: seatCount } },
        { new: true, session }
      );
      if (updatedEvent) {
        claimedConfirmed = true;
        syncEventFullStatus(updatedEvent);
        await updatedEvent.save({ session });
      }
    }

    const formResponses = validateAndNormalizeFormResponses(
      event.registrationFormFields || [],
      input.formResponses
    );

    const registrationCode = generateRegistrationCode(event.title.slice(0, 2) + '27');

    if (claimedConfirmed) {
      const [reg] = await Registration.create(
        [
          {
            registrationCode,
            eventId: event._id,
            participantId: actor._id,
            teamId,
            participationType: event.participationType,
            seatCount,
            status: 'confirmed',
            formResponses,
            confirmedAt: now,
            notes: input.notes?.trim() || '',
          },
        ],
        { session }
      );

      await issueQRPassForRegistration(reg, session);

      await createBulkNotifications(
        teamMemberIds.map((uid) => ({
          userId: uid,
          eventId: event._id,
          type: 'reg_confirmed' as const,
          title: `Confirmed: ${event.title}`,
          message: `Registration ${registrationCode} for "${event.title}" is confirmed!`,
          actionUrl: '/student/registrations',
        })),
        session
      );

      await createNotification(
        {
          userId: actor._id,
          eventId: event._id,
          type: 'qr_ready',
          title: `QR Pass Ready: ${event.title}`,
          message: `Your unique QR check-in pass for "${event.title}" (${registrationCode}) is now available.`,
          actionUrl: '/student/qr-passes',
        },
        session
      );

      await recordAudit(
        {
          actorId: actor._id,
          actorRole: actor.role,
          action: 'registration.confirmed',
          entityType: 'Registration',
          entityId: reg._id,
          eventId: event._id,
          metadata: { registrationCode, seatCount, participationType: event.participationType },
        },
        session
      );

      return {
        registration: reg,
        waitlistEntry: null,
        message: 'Registration confirmed! Your QR pass is ready.',
      };
    }

    // Otherwise add to smart waitlist atomically with monotonic position
    const bumpedEvent = await Event.findOneAndUpdate(
      { _id: event._id },
      { $inc: { waitlistSeq: 1 } },
      { new: true, session }
    );
    if (!bumpedEvent) throw new NotFoundError('Event not found');
    if (bumpedEvent.status === 'registration_open' && bumpedEvent.confirmedSeats + bumpedEvent.heldSeats >= bumpedEvent.maxCapacity) {
      bumpedEvent.status = 'full';
      await bumpedEvent.save({ session });
    }

    const position = bumpedEvent.waitlistSeq;
    const [reg] = await Registration.create(
      [
        {
          registrationCode,
          eventId: event._id,
          participantId: actor._id,
          teamId,
          participationType: event.participationType,
          seatCount,
          status: 'waitlisted',
          formResponses,
          notes: input.notes?.trim() || '',
        },
      ],
      { session }
    );

    const [waitlistEntry] = await WaitlistEntry.create(
      [
        {
          eventId: event._id,
          registrationId: reg._id,
          participantId: actor._id,
          teamId,
          position,
          seatCount,
          status: 'waiting',
          history: [
            {
              action: 'waitlisted',
              actorId: actor._id,
              note: `Added to waitlist at ticket #${position} (${seatCount} seat unit(s)).`,
              timestamp: now,
            },
          ],
        },
      ],
      { session }
    );

    await createBulkNotifications(
      teamMemberIds.map((uid) => ({
        userId: uid,
        eventId: event._id,
        type: 'waitlist_added' as const,
        title: `Waitlisted: ${event.title}`,
        message: `Event capacity is currently reached. Registration ${registrationCode} joined the waitlist (#${position}).`,
        actionUrl: '/student/registrations',
      })),
      session
    );

    await recordAudit(
      {
        actorId: actor._id,
        actorRole: actor.role,
        action: 'registration.waitlisted',
        entityType: 'Registration',
        entityId: reg._id,
        eventId: event._id,
        metadata: { registrationCode, position, seatCount },
      },
      session
    );

    return {
      registration: reg,
      waitlistEntry,
      message: `Event is currently full. Added to waitlist (#${position}).`,
    };
  });
}

export async function cancelRegistration(registrationId: string, reason: string | undefined, actor: IUser) {
  const peek = await Registration.findById(registrationId).select('eventId');
  if (!peek) throw new NotFoundError('Registration not found');
  await expireStaleOffers(String(peek.eventId));

  return withTransaction(async (session) => {
    const reg = await Registration.findById(registrationId).session(session);
    if (!reg) throw new NotFoundError('Registration not found');

    const event = await Event.findById(reg.eventId).session(session);
    if (!event) throw new NotFoundError('Event not found');

    const isSelf = reg.participantId.equals(actor._id);
    const isAdmin = actor.role === 'admin';
    const isOwner = actor.role === 'organizer' && event.organizerId.equals(actor._id);

    if (!isSelf && !isAdmin && !isOwner) {
      throw new ForbiddenError('You do not have permission to cancel this registration.');
    }

    if (reg.status === 'cancelled') {
      throw new ConflictError('Registration is already cancelled.');
    }
    if (reg.status === 'attended') {
      throw new BadRequestError('Cannot cancel a registration that has already been checked in.');
    }
    if (event.status === 'completed' && !isAdmin) {
      throw new BadRequestError('Cannot cancel registration for a completed event.');
    }

    const previousStatus = reg.status;
    reg.status = 'cancelled';
    reg.cancelledAt = new Date();
    reg.cancelReason = reason?.trim() || (isSelf ? 'Cancelled by participant' : 'Cancelled by organizer');
    await reg.save({ session });

    // Revoke any active QR pass immediately
    await revokeQRPassForRegistration(reg._id, 'Registration cancelled', session);

    if (previousStatus === 'confirmed') {
      event.confirmedSeats = Math.max(0, event.confirmedSeats - reg.seatCount);
      await event.save({ session });
      await offerSeatsToNextWaitlisted(event._id, session);
    } else if (previousStatus === 'waitlisted') {
      const entry = await WaitlistEntry.findOne({ registrationId: reg._id }).session(session);
      if (entry && ['waiting', 'offered'].includes(entry.status)) {
        const wasOffered = entry.status === 'offered';
        entry.status = 'cancelled';
        entry.respondedAt = new Date();
        entry.history.push({
          action: 'cancelled',
          actorId: actor._id,
          note: reg.cancelReason,
          timestamp: new Date(),
        });
        await entry.save({ session });

        if (wasOffered) {
          event.heldSeats = Math.max(0, event.heldSeats - entry.seatCount);
          await event.save({ session });
          await offerSeatsToNextWaitlisted(event._id, session);
        }
      }
    }

    // Unlock team if cancelled so leader may inspect history (keep disbanded/forming record clean)
    if (reg.teamId) {
      await Team.updateOne({ _id: reg.teamId }, { $set: { status: 'disbanded' } }, { session });
      await TeamMember.updateMany({ teamId: reg.teamId, status: 'active' }, { $set: { status: 'left' } }, { session });
    }

    const recipients = reg.teamId
      ? Array.from(new Set([String(reg.participantId), ...(await getTeamMemberUserIds(reg.teamId))]))
      : [String(reg.participantId)];

    await createBulkNotifications(
      recipients.map((uid) => ({
        userId: uid,
        eventId: event._id,
        type: 'reg_cancelled' as const,
        title: `Registration Cancelled: ${event.title}`,
        message: `Registration ${reg.registrationCode} for "${event.title}" has been cancelled.`,
        actionUrl: `/events/${event.slug}`,
      })),
      session
    );

    await recordAudit(
      {
        actorId: actor._id,
        actorRole: actor.role,
        action: 'registration.cancelled',
        entityType: 'Registration',
        entityId: reg._id,
        eventId: event._id,
        metadata: { previousStatus, reason: reg.cancelReason, seatCount: reg.seatCount },
      },
      session
    );

    return reg;
  });
}

export async function listMyRegistrations(userId: mongoose.Types.ObjectId) {
  await expireStaleOffers();
  // Include registrations where user is the direct participant OR active team member
  const teamMemberships = await TeamMember.find({ userId, status: 'active' }).select('teamId');
  const teamIds = teamMemberships.map((tm) => tm.teamId);

  const filter = teamIds.length
    ? { $or: [{ participantId: userId }, { teamId: { $in: teamIds } }] }
    : { participantId: userId };

  const regs = await Registration.find(filter)
    .sort({ createdAt: -1 })
    .populate('eventId', 'title slug venue eventDate startTime endTime status capacityUnit participationType resultsPublished certificatesEnabled posterFileId posterUrl')
    .populate('teamId', 'name inviteCode status');

  const regIds = regs.map((r) => r._id);
  const waitlistEntries = await WaitlistEntry.find({ registrationId: { $in: regIds } });
  const wlMap = new Map(waitlistEntries.map((w) => [String(w.registrationId), w]));

  // Compute live queue rank for waiting entries
  const eventWaitingCounts = new Map<string, number>();
  const eventIds = Array.from(new Set(waitlistEntries.filter((w) => w.status === 'waiting').map((w) => String(w.eventId))));
  for (const evId of eventIds) {
    const queue = await WaitlistEntry.find({ eventId: evId, status: 'waiting' }).sort({ position: 1 }).select('_id');
    queue.forEach((item, idx) => eventWaitingCounts.set(String(item._id), idx + 1));
  }

  return regs.map((r) => {
    const wl = wlMap.get(String(r._id)) || null;
    return {
      ...r.toObject(),
      waitlistEntry: wl
        ? {
            ...wl.toObject(),
            queueRank: wl.status === 'waiting' ? eventWaitingCounts.get(String(wl._id)) || wl.position : null,
          }
        : null,
    };
  });
}

export async function listEventRegistrations(
  eventId: string,
  query: { page?: unknown; limit?: unknown; status?: string; search?: string }
) {
  await expireStaleOffers(eventId);
  const pagination = parsePagination(query, 25, 100);
  const filter: Record<string, unknown> = { eventId: new mongoose.Types.ObjectId(eventId) };

  if (
    query.status &&
    ['pending', 'confirmed', 'waitlisted', 'cancelled', 'attended', 'absent'].includes(query.status)
  ) {
    filter.status = query.status;
  }

  let items = await Registration.find(filter)
    .sort({ createdAt: -1 })
    .populate('participantId', 'name email rollNumber department phone')
    .populate('teamId', 'name inviteCode');

  if (query.search?.trim()) {
    const q = query.search.trim().toLowerCase();
    items = items.filter((r) => {
      const p = r.participantId as unknown as { name?: string; email?: string; rollNumber?: string };
      const t = r.teamId as unknown as { name?: string } | null;
      return (
        r.registrationCode.toLowerCase().includes(q) ||
        (p?.name || '').toLowerCase().includes(q) ||
        (p?.email || '').toLowerCase().includes(q) ||
        (p?.rollNumber || '').toLowerCase().includes(q) ||
        (t?.name || '').toLowerCase().includes(q)
      );
    });
  }

  const total = items.length;
  const paged = items.slice(pagination.skip, pagination.skip + pagination.limit);

  return {
    items: paged,
    meta: buildPaginationMeta(total, pagination),
  };
}

export async function getRegistrationDetail(regId: string, actor: IUser) {
  const reg = await Registration.findById(regId)
    .populate('eventId', 'title slug venue eventDate startTime endTime status organizerId certificatesEnabled resultsPublished')
    .populate('participantId', 'name email rollNumber department')
    .populate('teamId', 'name inviteCode');
  if (!reg) throw new NotFoundError('Registration not found');

  const eventObj = reg.eventId as unknown as { organizerId?: mongoose.Types.ObjectId };
  const participantObj = reg.participantId as unknown as { _id: mongoose.Types.ObjectId };
  const isOwner = participantObj._id.equals(actor._id);
  const isAdmin = actor.role === 'admin';
  const isOrg = actor.role === 'organizer' && eventObj?.organizerId?.equals(actor._id);

  if (!isOwner && !isAdmin && !isOrg) {
    throw new ForbiddenError('You cannot view this registration.');
  }
  const waitlistEntry = await WaitlistEntry.findOne({ registrationId: reg._id });
  return { registration: reg, waitlistEntry };
}
