import mongoose, { ClientSession } from 'mongoose';
import { Event, IEvent, IUser, Registration, TeamMember, WaitlistEntry } from '../models';
import { BadRequestError, ConflictError, ForbiddenError, NotFoundError } from '../utils/errors';
import { withTransaction } from '../utils/transaction';
import { recordAudit } from './audit.service';
import { createNotification } from './notification.service';
import { issueQRPassForRegistration } from './qr.service';

export function syncEventFullStatus(event: IEvent): void {
  const reserved = event.confirmedSeats + event.heldSeats;
  if (event.status === 'registration_open' && reserved >= event.maxCapacity) {
    event.status = 'full';
  } else if (event.status === 'full' && reserved < event.maxCapacity) {
    event.status = 'registration_open';
  }
}

export async function offerSeatsToNextWaitlisted(
  eventId: mongoose.Types.ObjectId | string,
  session: ClientSession
): Promise<number> {
  const event = await Event.findById(eventId).session(session);
  if (!event || !['registration_open', 'full'].includes(event.status)) {
    return 0;
  }

  let available = event.maxCapacity - (event.confirmedSeats + event.heldSeats);
  if (available <= 0) {
    syncEventFullStatus(event);
    await event.save({ session });
    return 0;
  }

  const waitingEntries = await WaitlistEntry.find({
    eventId: event._id,
    status: 'waiting',
  })
    .sort({ position: 1 })
    .session(session);

  let offersSent = 0;
  const now = new Date();
  const offerDurationMs = (event.waitlistOfferHours || 24) * 60 * 60 * 1000;

  for (const entry of waitingEntries) {
    if (available <= 0) break;

    if (entry.seatCount <= available) {
      entry.status = 'offered';
      entry.offerSentAt = now;
      entry.offerExpiresAt = new Date(now.getTime() + offerDurationMs);
      entry.history.push({
        action: 'offered',
        note: `Automatically offered ${entry.seatCount} seat(s). Expires ${entry.offerExpiresAt.toISOString()}.`,
        timestamp: now,
      });
      await entry.save({ session });

      event.heldSeats += entry.seatCount;
      available -= entry.seatCount;
      offersSent += 1;

      await createNotification(
        {
          userId: entry.participantId,
          eventId: event._id,
          type: 'waitlist_offered',
          title: `Seat Offered: ${event.title}`,
          message: `A seat opened up for "${event.title}"! Accept your waitlist offer within ${event.waitlistOfferHours} hour(s) before it expires.`,
          actionUrl: '/student/registrations',
          sendEmail: false,
        },
        session
      );
    } else if (event.waitlistPolicy === 'strict_fifo') {
      // Never split a team; under strict_fifo pause queue until enough seats open
      break;
    }
    // Under skip_to_fit, keep oversized team entry waiting at its position and try smaller entries
  }

  syncEventFullStatus(event);
  await event.save({ session });
  return offersSent;
}

export async function expireStaleOffers(eventId?: string): Promise<number> {
  const now = new Date();
  const filter: Record<string, unknown> = {
    status: 'offered',
    offerExpiresAt: { $lte: now },
  };
  if (eventId && mongoose.isValidObjectId(eventId)) {
    filter.eventId = new mongoose.Types.ObjectId(eventId);
  }

  const stale = await WaitlistEntry.find(filter).select('_id eventId').limit(100);
  if (!stale.length) return 0;

  const groupedByEvent = new Map<string, string[]>();
  for (const item of stale) {
    const key = String(item.eventId);
    const list = groupedByEvent.get(key) || [];
    list.push(String(item._id));
    groupedByEvent.set(key, list);
  }

  let expiredTotal = 0;

  for (const [evId, entryIds] of groupedByEvent.entries()) {
    await withTransaction(async (session) => {
      const event = await Event.findById(evId).session(session);
      if (!event) return;

      for (const entryId of entryIds) {
        const entry = await WaitlistEntry.findOne({
          _id: entryId,
          status: 'offered',
          offerExpiresAt: { $lte: new Date() },
        }).session(session);
        if (!entry) continue;

        entry.status = 'expired';
        entry.respondedAt = new Date();
        entry.history.push({
          action: 'expired',
          note: 'Waitlist offer expired without response; seat released to next eligible entry.',
          timestamp: new Date(),
        });
        await entry.save({ session });

        event.heldSeats = Math.max(0, event.heldSeats - entry.seatCount);

        await Registration.updateOne(
          { _id: entry.registrationId, status: 'waitlisted' },
          {
            $set: {
              status: 'cancelled',
              cancelledAt: new Date(),
              cancelReason: 'Waitlist promotion offer expired',
            },
          },
          { session }
        );

        await createNotification(
          {
            userId: entry.participantId,
            eventId: event._id,
            type: 'waitlist_expired',
            title: `Offer Expired: ${event.title}`,
            message: `Your waitlist offer for "${event.title}" has expired and was passed to the next eligible participant.`,
            actionUrl: `/events/${event.slug}`,
          },
          session
        );

        await recordAudit(
          {
            actorRole: 'system',
            action: 'waitlist.offer_expired',
            entityType: 'WaitlistEntry',
            entityId: entry._id,
            eventId: event._id,
            metadata: { position: entry.position, seatCount: entry.seatCount },
          },
          session
        );

        expiredTotal += 1;
      }

      await event.save({ session });
      await offerSeatsToNextWaitlisted(event._id, session);
    });
  }

  return expiredTotal;
}

export async function getEventWaitlist(eventId: string) {
  await expireStaleOffers(eventId);
  const entries = await WaitlistEntry.find({ eventId })
    .sort({ position: 1 })
    .populate('participantId', 'name email rollNumber department')
    .populate('teamId', 'name inviteCode')
    .populate('registrationId', 'registrationCode status participationType seatCount createdAt');
  return entries;
}

export async function acceptWaitlistOffer(entryId: string, actor: IUser) {
  const peek = await WaitlistEntry.findById(entryId).select('eventId');
  if (!peek) throw new NotFoundError('Waitlist entry not found');
  await expireStaleOffers(String(peek.eventId));

  return withTransaction(async (session) => {
    const entry = await WaitlistEntry.findById(entryId).session(session);
    if (!entry) throw new NotFoundError('Waitlist entry not found');

    if (!entry.participantId.equals(actor._id)) {
      throw new ForbiddenError('Only the waitlisted participant can accept this offer.');
    }
    if (entry.status === 'expired') {
      throw new ConflictError('This waitlist offer has expired.', 'OFFER_EXPIRED');
    }
    if (entry.status !== 'offered') {
      throw new BadRequestError(`Cannot accept waitlist entry in status "${entry.status}".`);
    }
    if (entry.offerExpiresAt && entry.offerExpiresAt.getTime() <= Date.now()) {
      throw new ConflictError('This waitlist offer has expired.', 'OFFER_EXPIRED');
    }

    const event = await Event.findById(entry.eventId).session(session);
    if (!event || !['registration_open', 'full'].includes(event.status)) {
      throw new BadRequestError('This event is no longer accepting registrations.');
    }

    const registration = await Registration.findById(entry.registrationId).session(session);
    if (!registration) throw new NotFoundError('Associated registration not found');

    // Convert reserved hold into confirmed seat atomically
    event.heldSeats = Math.max(0, event.heldSeats - entry.seatCount);
    event.confirmedSeats += entry.seatCount;
    syncEventFullStatus(event);
    await event.save({ session });

    entry.status = 'accepted';
    entry.respondedAt = new Date();
    entry.history.push({
      action: 'accepted',
      actorId: actor._id,
      note: 'Participant accepted the waitlist seat offer.',
      timestamp: new Date(),
    });
    await entry.save({ session });

    registration.status = 'confirmed';
    registration.confirmedAt = new Date();
    await registration.save({ session });

    await issueQRPassForRegistration(registration, session);

    await createNotification(
      {
        userId: actor._id,
        eventId: event._id,
        type: 'reg_confirmed',
        title: `Registration Confirmed: ${event.title}`,
        message: `You accepted your waitlist offer for "${event.title}". Your QR check-in pass is now ready.`,
        actionUrl: '/student/qr-passes',
      },
      session
    );

    await createNotification(
      {
        userId: actor._id,
        eventId: event._id,
        type: 'qr_ready',
        title: `QR Pass Available: ${event.title}`,
        message: `Your unique QR pass for "${event.title}" (${registration.registrationCode}) is ready for check-in.`,
        actionUrl: '/student/qr-passes',
      },
      session
    );

    await recordAudit(
      {
        actorId: actor._id,
        actorRole: actor.role,
        action: 'waitlist.offer_accepted',
        entityType: 'WaitlistEntry',
        entityId: entry._id,
        eventId: event._id,
        metadata: { registrationId: String(registration._id), seatCount: entry.seatCount },
      },
      session
    );

    return { entry, registration };
  });
}

export async function declineWaitlistOffer(entryId: string, actor: IUser) {
  return withTransaction(async (session) => {
    const entry = await WaitlistEntry.findById(entryId).session(session);
    if (!entry) throw new NotFoundError('Waitlist entry not found');

    if (!entry.participantId.equals(actor._id)) {
      throw new ForbiddenError('Only the waitlisted participant can decline this offer.');
    }
    if (entry.status !== 'offered') {
      throw new BadRequestError(`Cannot decline waitlist entry in status "${entry.status}".`);
    }

    const event = await Event.findById(entry.eventId).session(session);
    if (!event) throw new NotFoundError('Event not found');

    entry.status = 'declined';
    entry.respondedAt = new Date();
    entry.history.push({
      action: 'declined',
      actorId: actor._id,
      note: 'Participant declined the offered seat.',
      timestamp: new Date(),
    });
    await entry.save({ session });

    await Registration.updateOne(
      { _id: entry.registrationId },
      { $set: { status: 'cancelled', cancelledAt: new Date(), cancelReason: 'Declined waitlist offer' } },
      { session }
    );

    event.heldSeats = Math.max(0, event.heldSeats - entry.seatCount);
    await event.save({ session });

    await offerSeatsToNextWaitlisted(event._id, session);

    await recordAudit(
      {
        actorId: actor._id,
        actorRole: actor.role,
        action: 'waitlist.offer_declined',
        entityType: 'WaitlistEntry',
        entityId: entry._id,
        eventId: event._id,
      },
      session
    );

    return entry;
  });
}

export async function organizerOverridePromote(entryId: string, reason: string, actor: IUser) {
  const peek = await WaitlistEntry.findById(entryId).select('eventId');
  if (!peek) throw new NotFoundError('Waitlist entry not found');
  await expireStaleOffers(String(peek.eventId));

  return withTransaction(async (session) => {
    const entry = await WaitlistEntry.findById(entryId).session(session);
    if (!entry) throw new NotFoundError('Waitlist entry not found');
    const event = await Event.findById(entry.eventId).session(session);
    if (!event) throw new NotFoundError('Event not found');

    if (actor.role !== 'admin' && !event.organizerId.equals(actor._id)) {
      throw new ForbiddenError('You can only override waitlists for your own events.');
    }
    if (!['waiting', 'offered'].includes(entry.status)) {
      throw new BadRequestError(`Cannot promote entry in status "${entry.status}".`);
    }

    if (entry.status === 'waiting') {
      const available = event.maxCapacity - (event.confirmedSeats + event.heldSeats);
      if (entry.seatCount > available) {
        throw new ConflictError(
          `Only ${available} seat(s) available, but this entry needs ${entry.seatCount}. Increase event capacity or bypass an active offer first.`,
          'CAPACITY_EXCEEDED'
        );
      }
      event.confirmedSeats += entry.seatCount;
    } else {
      // entry.status === 'offered' — seat already held
      event.heldSeats = Math.max(0, event.heldSeats - entry.seatCount);
      event.confirmedSeats += entry.seatCount;
    }

    syncEventFullStatus(event);
    await event.save({ session });

    const reg = await Registration.findById(entry.registrationId).session(session);
    if (!reg) throw new NotFoundError('Associated registration not found');
    reg.status = 'confirmed';
    reg.confirmedAt = new Date();
    await reg.save({ session });

    const previousStatus = entry.status;
    entry.status = 'accepted';
    entry.respondedAt = new Date();
    entry.history.push({
      action: 'override_promoted',
      actorId: actor._id,
      note: reason.trim(),
      timestamp: new Date(),
    });
    await entry.save({ session });

    await issueQRPassForRegistration(reg, session);

    await createNotification(
      {
        userId: entry.participantId,
        eventId: event._id,
        type: 'reg_confirmed',
        title: `Confirmed by Organizer: ${event.title}`,
        message: `You were promoted from the waitlist and confirmed for "${event.title}". Note: ${reason.trim()}`,
        actionUrl: '/student/qr-passes',
      },
      session
    );

    await recordAudit(
      {
        actorId: actor._id,
        actorRole: actor.role,
        action: 'waitlist.override_promoted',
        entityType: 'WaitlistEntry',
        entityId: entry._id,
        eventId: event._id,
        metadata: { previousStatus, reason: reason.trim(), seatCount: entry.seatCount },
      },
      session
    );

    return { entry, registration: reg };
  });
}

export async function organizerBypassWaitlistEntry(entryId: string, reason: string, actor: IUser) {
  return withTransaction(async (session) => {
    const entry = await WaitlistEntry.findById(entryId).session(session);
    if (!entry) throw new NotFoundError('Waitlist entry not found');
    const event = await Event.findById(entry.eventId).session(session);
    if (!event) throw new NotFoundError('Event not found');

    if (actor.role !== 'admin' && !event.organizerId.equals(actor._id)) {
      throw new ForbiddenError('You can only manage waitlists for your own events.');
    }
    if (!['waiting', 'offered'].includes(entry.status)) {
      throw new BadRequestError(`Cannot bypass entry in status "${entry.status}".`);
    }

    const wasOffered = entry.status === 'offered';
    entry.status = 'bypassed';
    entry.respondedAt = new Date();
    entry.history.push({
      action: 'bypassed',
      actorId: actor._id,
      note: reason.trim(),
      timestamp: new Date(),
    });
    await entry.save({ session });

    await Registration.updateOne(
      { _id: entry.registrationId },
      { $set: { status: 'cancelled', cancelledAt: new Date(), cancelReason: `Waitlist bypassed: ${reason.trim()}` } },
      { session }
    );

    if (wasOffered) {
      event.heldSeats = Math.max(0, event.heldSeats - entry.seatCount);
      await event.save({ session });
      await offerSeatsToNextWaitlisted(event._id, session);
    }

    await createNotification(
      {
        userId: entry.participantId,
        eventId: event._id,
        type: 'reg_cancelled',
        title: `Waitlist Updated: ${event.title}`,
        message: `Your waitlist entry for "${event.title}" was bypassed by the organizer. Reason: ${reason.trim()}`,
        actionUrl: `/events/${event.slug}`,
      },
      session
    );

    await recordAudit(
      {
        actorId: actor._id,
        actorRole: actor.role,
        action: 'waitlist.override_bypassed',
        entityType: 'WaitlistEntry',
        entityId: entry._id,
        eventId: event._id,
        metadata: { reason: reason.trim(), wasOffered },
      },
      session
    );

    return entry;
  });
}

export async function getTeamMemberUserIds(teamId?: mongoose.Types.ObjectId | null): Promise<string[]> {
  if (!teamId) return [];
  const members = await TeamMember.find({ teamId, status: 'active' }).select('userId');
  return members.map((m) => String(m.userId));
}
