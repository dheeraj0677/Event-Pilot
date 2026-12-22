import mongoose from 'mongoose';
import { deletePosterFile, uploadPosterBuffer } from '../config/gridfs';
import {
  Category,
  EvaluationCriterion,
  Event,
  EventStatus,
  IEvent,
  IUser,
  Registration,
  WaitlistEntry,
} from '../models';
import { slugify } from '../utils/crypto';
import { BadRequestError, ForbiddenError, NotFoundError } from '../utils/errors';
import { buildPaginationMeta, parsePagination } from '../utils/pagination';
import { recordAudit } from './audit.service';
import { createBulkNotifications } from './notification.service';
import { revokeQRPassForRegistration } from './qr.service';

const ALLOWED_TRANSITIONS: Record<EventStatus, EventStatus[]> = {
  draft: ['published', 'registration_open', 'cancelled'],
  published: ['draft', 'registration_open', 'cancelled'],
  registration_open: ['full', 'completed', 'cancelled'],
  full: ['registration_open', 'completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

export function serializeEvent(event: IEvent) {
  const obj = event.toObject ? event.toObject() : { ...event };
  const reservedSeats = (obj.confirmedSeats || 0) + (obj.heldSeats || 0);
  const availableSeats = Math.max(0, (obj.maxCapacity || 0) - reservedSeats);
  return {
    ...obj,
    reservedSeats,
    availableSeats,
    posterEndpoint: obj.posterFileId ? `/api/v1/events/${obj._id}/poster` : obj.posterUrl || null,
  };
}

async function generateUniqueSlug(title: string, excludeId?: string): Promise<string> {
  const base = slugify(title) || 'event';
  let slug = base;
  let counter = 1;
  while (true) {
    const query: Record<string, unknown> = { slug };
    if (excludeId) query._id = { $ne: excludeId };
    const exists = await Event.exists(query);
    if (!exists) return slug;
    counter += 1;
    slug = `${base}-${counter}`;
  }
}

export async function createEvent(input: Record<string, unknown>, actor: IUser) {
  const category = await Category.findById(input.categoryId);
  if (!category || !category.isActive) {
    throw new BadRequestError('Selected category does not exist or is inactive.');
  }

  const participationType = input.participationType as 'individual' | 'team';
  const capacityUnit =
    participationType === 'individual'
      ? 'PARTICIPANT'
      : ((input.capacityUnit as 'PARTICIPANT' | 'TEAM') || 'TEAM');
  const minTeamSize = participationType === 'team' ? Number(input.minTeamSize || 2) : 1;
  const maxTeamSize = participationType === 'team' ? Number(input.maxTeamSize || 4) : 1;

  if (maxTeamSize < minTeamSize) {
    throw new BadRequestError('Maximum team size cannot be less than minimum team size.');
  }

  const regOpensAt = new Date(String(input.regOpensAt));
  const regClosesAt = new Date(String(input.regClosesAt));
  const eventDate = new Date(String(input.eventDate));
  if (regClosesAt <= regOpensAt) {
    throw new BadRequestError('Registration closing date must be after the opening date.');
  }

  const slug = await generateUniqueSlug(String(input.title));
  const event = await Event.create({
    title: String(input.title).trim(),
    slug,
    description: String(input.description).trim(),
    categoryId: category._id,
    clubId: actor.clubId || (input.clubId ? new mongoose.Types.ObjectId(String(input.clubId)) : null),
    organizerId: actor._id,
    posterUrl: typeof input.posterUrl === 'string' ? input.posterUrl.trim() : '',
    eventDate,
    startTime: String(input.startTime),
    endTime: String(input.endTime),
    venue: String(input.venue).trim(),
    regOpensAt,
    regClosesAt,
    maxCapacity: Number(input.maxCapacity),
    capacityUnit,
    participationType,
    minTeamSize,
    maxTeamSize,
    eligibility: typeof input.eligibility === 'string' ? input.eligibility.trim() : 'Open to all VIT-AP students.',
    rules: typeof input.rules === 'string' ? input.rules.trim() : '',
    evaluationType: input.evaluationType || 'ranked',
    informationalFee: Number(input.informationalFee || 0),
    waitlistOfferHours: Number(input.waitlistOfferHours || 24),
    waitlistPolicy: input.waitlistPolicy || 'skip_to_fit',
    certificatesEnabled: input.certificatesEnabled !== undefined ? Boolean(input.certificatesEnabled) : true,
    status: 'draft',
  });

  await recordAudit({
    actorId: actor._id,
    actorRole: actor.role,
    action: 'event.created',
    entityType: 'Event',
    entityId: event._id,
    eventId: event._id,
    metadata: { title: event.title, maxCapacity: event.maxCapacity, participationType },
  });

  return serializeEvent(await event.populate(['categoryId', { path: 'organizerId', select: 'name email department' }]));
}

export async function listPublicEvents(query: {
  page?: unknown;
  limit?: unknown;
  search?: string;
  category?: string;
  club?: string;
  status?: string;
  participationType?: string;
  upcoming?: string;
  timeWindow?: string;
  sort?: string;
}) {
  const pagination = parsePagination(query, 12, 50);
  const filter: Record<string, unknown> = {
    status: { $in: ['published', 'registration_open', 'full', 'completed', 'cancelled'] },
  };

  if (
    query.status &&
    ['published', 'registration_open', 'full', 'completed', 'cancelled'].includes(query.status)
  ) {
    filter.status = query.status;
  }
  if (query.participationType && ['individual', 'team'].includes(query.participationType)) {
    filter.participationType = query.participationType;
  }
  if (query.category) {
    if (mongoose.isValidObjectId(query.category)) {
      filter.categoryId = new mongoose.Types.ObjectId(query.category);
    } else {
      const cat = await Category.findOne({ slug: query.category.toLowerCase() });
      if (!cat) {
        return { items: [], meta: buildPaginationMeta(0, pagination) };
      }
      filter.categoryId = cat._id;
    }
  }
  if (query.club) {
    if (mongoose.isValidObjectId(query.club)) {
      filter.clubId = new mongoose.Types.ObjectId(query.club);
    } else {
      const { Club } = await import('../models');
      const clubDoc = await Club.findOne({ slug: query.club.toLowerCase() });
      if (!clubDoc) return { items: [], meta: buildPaginationMeta(0, pagination) };
      filter.clubId = clubDoc._id;
    }
  }

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const endOfToday = new Date(startOfToday);
  endOfToday.setHours(23, 59, 59, 999);

  if (query.timeWindow === 'today') {
    filter.eventDate = { $gte: startOfToday, $lte: endOfToday };
  } else if (query.timeWindow === 'week') {
    const endOfWeek = new Date(startOfToday.getTime() + 7 * 86400 * 1000);
    filter.eventDate = { $gte: startOfToday, $lte: endOfWeek };
  } else if (query.timeWindow === 'past') {
    filter.eventDate = { $lt: startOfToday };
  } else if (query.upcoming === 'true' || query.timeWindow === 'upcoming') {
    filter.eventDate = { $gte: startOfToday };
    if (!query.status) {
      filter.status = { $in: ['published', 'registration_open', 'full'] };
    }
  }
  if (query.search?.trim()) {
    const q = query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { title: { $regex: q, $options: 'i' } },
      { description: { $regex: q, $options: 'i' } },
      { venue: { $regex: q, $options: 'i' } },
    ];
  }

  let sortOption: Record<string, 1 | -1> = { eventDate: 1 };
  if (query.sort === 'newest') sortOption = { createdAt: -1 };
  else if (query.sort === 'popular') sortOption = { confirmedSeats: -1, eventDate: 1 };
  else if (query.sort === 'date_desc') sortOption = { eventDate: -1 };

  const [events, total] = await Promise.all([
    Event.find(filter)
      .sort(sortOption)
      .skip(pagination.skip)
      .limit(pagination.limit)
      .populate('categoryId', 'name slug colorToken')
      .populate('clubId', 'name slug logoFileId logoUrl verified')
      .populate('organizerId', 'name department'),
    Event.countDocuments(filter),
  ]);

  return {
    items: events.map(serializeEvent),
    meta: buildPaginationMeta(total, pagination),
  };
}

export async function listManagedEvents(actor: IUser, query: { page?: unknown; limit?: unknown; status?: string; search?: string }) {
  const pagination = parsePagination(query, 20, 100);
  const filter: Record<string, unknown> =
    actor.role === 'admin'
      ? {}
      : actor.role === 'club_admin' && actor.clubId
      ? { clubId: actor.clubId }
      : { organizerId: actor._id };
  if (query.status && ['draft', 'published', 'registration_open', 'full', 'completed', 'cancelled'].includes(query.status)) {
    filter.status = query.status;
  }
  if (query.search?.trim()) {
    const q = query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.title = { $regex: q, $options: 'i' };
  }
  const [events, total] = await Promise.all([
    Event.find(filter)
      .sort({ createdAt: -1 })
      .skip(pagination.skip)
      .limit(pagination.limit)
      .populate('categoryId', 'name slug colorToken')
      .populate('clubId', 'name slug logoFileId logoUrl verified')
      .populate('organizerId', 'name email department'),
    Event.countDocuments(filter),
  ]);
  return {
    items: events.map(serializeEvent),
    meta: buildPaginationMeta(total, pagination),
  };
}

export async function getEventByIdOrSlug(idOrSlug: string, requester?: IUser) {
  const filter = mongoose.isValidObjectId(idOrSlug) ? { _id: idOrSlug } : { slug: idOrSlug.toLowerCase() };
  const event = await Event.findOne(filter)
    .populate('categoryId', 'name slug colorToken')
    .populate('clubId', 'name slug tagline logoFileId logoUrl officialEmail instagramHandle verified followersCount')
    .populate('organizerId', 'name email department');

  if (!event) throw new NotFoundError('Event not found');

  const organizerObj = event.organizerId as unknown as { _id: mongoose.Types.ObjectId };
  const clubObj = event.clubId as unknown as { _id?: mongoose.Types.ObjectId } | null;
  const isOwnerOrAdmin =
    requester &&
    (requester.role === 'admin' ||
      organizerObj._id.equals(requester._id) ||
      (requester.role === 'club_admin' && requester.clubId && clubObj?._id?.equals(requester.clubId)));

  if (event.status === 'draft' && !isOwnerOrAdmin) {
    throw new ForbiddenError('Draft events are not publicly visible.');
  }

  const [criteriaCount, waitlistedCount] = await Promise.all([
    EvaluationCriterion.countDocuments({ eventId: event._id }),
    WaitlistEntry.countDocuments({ eventId: event._id, status: { $in: ['waiting', 'offered'] } }),
  ]);

  return {
    ...serializeEvent(event),
    criteriaCount,
    waitlistedCount,
  };
}

function assertEventManager(event: IEvent, actor: IUser) {
  if (actor.role === 'admin') return;
  if (actor.role === 'club_admin' && event.clubId && actor.clubId && event.clubId.equals(actor.clubId)) return;
  if (event.organizerId.equals(actor._id)) return;
  throw new ForbiddenError('You can only manage events belonging to your club.');
}

export async function updateEvent(eventId: string, input: Record<string, unknown>, actor: IUser) {
  const event = await Event.findById(eventId);
  if (!event) throw new NotFoundError('Event not found');
  assertEventManager(event, actor);
  if (event.status === 'cancelled' || event.status === 'completed') {
    throw new BadRequestError(`Events in "${event.status}" status cannot be edited.`);
  }

  const activeRegs = await Registration.countDocuments({
    eventId: event._id,
    status: { $in: ['pending', 'confirmed', 'waitlisted', 'attended'] },
  });

  if (activeRegs > 0) {
    if (input.participationType && input.participationType !== event.participationType) {
      throw new BadRequestError('Cannot change participation type after registrations exist.');
    }
    if (input.capacityUnit && input.capacityUnit !== event.capacityUnit) {
      throw new BadRequestError('Cannot change capacity unit after registrations exist.');
    }
  }

  if (input.maxCapacity !== undefined) {
    const nextCap = Number(input.maxCapacity);
    const reserved = event.confirmedSeats + event.heldSeats;
    if (nextCap < reserved) {
      throw new BadRequestError(
        `Capacity cannot be lowered below currently reserved seats (${reserved}).`
      );
    }
    event.maxCapacity = nextCap;
    if (event.status === 'full' && nextCap > reserved) {
      event.status = 'registration_open';
    } else if (event.status === 'registration_open' && nextCap === reserved) {
      event.status = 'full';
    }
  }

  if (input.categoryId) {
    const cat = await Category.findById(input.categoryId);
    if (!cat || !cat.isActive) throw new BadRequestError('Invalid or inactive category.');
    event.categoryId = cat._id;
  }

  const simpleFields = [
    'title',
    'description',
    'posterUrl',
    'startTime',
    'endTime',
    'venue',
    'eligibility',
    'rules',
    'evaluationType',
    'informationalFee',
    'waitlistOfferHours',
    'waitlistPolicy',
    'certificatesEnabled',
    'participationType',
    'capacityUnit',
    'minTeamSize',
    'maxTeamSize',
  ] as const;

  for (const field of simpleFields) {
    if (input[field] !== undefined) {
      (event as unknown as Record<string, unknown>)[field] = input[field];
    }
  }

  if (input.eventDate) event.eventDate = new Date(String(input.eventDate));
  if (input.regOpensAt) event.regOpensAt = new Date(String(input.regOpensAt));
  if (input.regClosesAt) event.regClosesAt = new Date(String(input.regClosesAt));
  if (event.regClosesAt <= event.regOpensAt) {
    throw new BadRequestError('Registration closing date must be after the opening date.');
  }
  if (event.participationType === 'individual') {
    event.capacityUnit = 'PARTICIPANT';
    event.minTeamSize = 1;
    event.maxTeamSize = 1;
  } else if (event.maxTeamSize < event.minTeamSize) {
    throw new BadRequestError('Maximum team size cannot be less than minimum team size.');
  }

  await event.save();

  // Notify active registrants of meaningful updates when event is already live
  if (['published', 'registration_open', 'full'].includes(event.status) && activeRegs > 0) {
    const regs = await Registration.find({
      eventId: event._id,
      status: { $in: ['confirmed', 'waitlisted'] },
    }).select('participantId');
    const uniqueUsers = Array.from(new Set(regs.map((r) => String(r.participantId))));
    await createBulkNotifications(
      uniqueUsers.map((uid) => ({
        userId: uid,
        eventId: event._id,
        type: 'event_updated',
        title: `Update: ${event.title}`,
        message: `Event details for "${event.title}" have been updated by the organizer. Please review the latest schedule and rules.`,
        actionUrl: `/events/${event.slug}`,
      }))
    );
  }

  await recordAudit({
    actorId: actor._id,
    actorRole: actor.role,
    action: 'event.updated',
    entityType: 'Event',
    entityId: event._id,
    eventId: event._id,
    metadata: { updatedFields: Object.keys(input) },
  });

  return serializeEvent(await event.populate(['categoryId', { path: 'organizerId', select: 'name email department' }]));
}

export async function transitionEventStatus(
  eventId: string,
  targetStatus: EventStatus,
  reason: string | undefined,
  actor: IUser
) {
  const event = await Event.findById(eventId);
  if (!event) throw new NotFoundError('Event not found');
  assertEventManager(event, actor);

  if (event.status === targetStatus) {
    return serializeEvent(event);
  }

  const allowed = ALLOWED_TRANSITIONS[event.status] || [];
  if (!allowed.includes(targetStatus)) {
    throw new BadRequestError(
      `Invalid status transition from "${event.status}" to "${targetStatus}".`,
      'INVALID_STATUS_TRANSITION'
    );
  }

  if (targetStatus === 'draft') {
    const regCount = await Registration.countDocuments({ eventId: event._id });
    if (regCount > 0) {
      throw new BadRequestError('Cannot revert event to draft after registrations exist.');
    }
  }

  const previousStatus = event.status;
  event.status = targetStatus;
  if (reason) event.statusReason = reason.trim();
  await event.save();

  if (targetStatus === 'cancelled') {
    const regs = await Registration.find({
      eventId: event._id,
      status: { $in: ['pending', 'confirmed', 'waitlisted'] },
    });
    for (const reg of regs) {
      reg.status = 'cancelled';
      reg.cancelledAt = new Date();
      reg.cancelReason = reason?.trim() || 'Event cancelled by organizer';
      await reg.save();
      await revokeQRPassForRegistration(reg._id, 'Event cancelled');
    }
    await WaitlistEntry.updateMany(
      { eventId: event._id, status: { $in: ['waiting', 'offered'] } },
      { $set: { status: 'cancelled', respondedAt: new Date() } }
    );
    event.confirmedSeats = 0;
    event.heldSeats = 0;
    await event.save();

    const uniqueUsers = Array.from(new Set(regs.map((r) => String(r.participantId))));
    await createBulkNotifications(
      uniqueUsers.map((uid) => ({
        userId: uid,
        eventId: event._id,
        type: 'event_updated',
        title: `Event Cancelled: ${event.title}`,
        message: reason?.trim() || `"${event.title}" has been cancelled. Your registration is no longer active.`,
        actionUrl: `/events/${event.slug}`,
      }))
    );
  }

  await recordAudit({
    actorId: actor._id,
    actorRole: actor.role,
    action: `event.status_${targetStatus}`,
    entityType: 'Event',
    entityId: event._id,
    eventId: event._id,
    metadata: { previousStatus, targetStatus, reason: reason || '' },
  });

  return serializeEvent(event);
}

export async function deleteDraftEvent(eventId: string, actor: IUser) {
  const event = await Event.findById(eventId);
  if (!event) throw new NotFoundError('Event not found');
  assertEventManager(event, actor);
  if (event.status !== 'draft') {
    throw new BadRequestError('Only draft events can be deleted. Cancel published events instead.');
  }
  const regCount = await Registration.countDocuments({ eventId: event._id });
  if (regCount > 0) {
    throw new BadRequestError('Cannot delete an event that has registrations.');
  }
  if (event.posterFileId) {
    await deletePosterFile(event.posterFileId);
  }
  await EvaluationCriterion.deleteMany({ eventId: event._id });
  await Event.deleteOne({ _id: event._id });

  await recordAudit({
    actorId: actor._id,
    actorRole: actor.role,
    action: 'event.deleted',
    entityType: 'Event',
    entityId: eventId,
    metadata: { title: event.title },
  });
}

export async function saveEventPoster(
  eventId: string,
  buffer: Buffer,
  originalName: string,
  mimeType: string,
  actor: IUser
) {
  const event = await Event.findById(eventId);
  if (!event) throw new NotFoundError('Event not found');
  assertEventManager(event, actor);
  const oldFileId = event.posterFileId;
  const safeName = `${event.slug}-${Date.now()}.${mimeType.split('/')[1] || 'png'}`.replace(/[^a-zA-Z0-9._-]/g, '');
  const newFileId = await uploadPosterBuffer(buffer, safeName || originalName, mimeType);
  event.posterFileId = newFileId;
  await event.save();
  if (oldFileId) {
    await deletePosterFile(oldFileId);
  }
  await recordAudit({
    actorId: actor._id,
    actorRole: actor.role,
    action: 'event.poster_uploaded',
    entityType: 'Event',
    entityId: event._id,
    eventId: event._id,
    metadata: { mimeType, sizeBytes: buffer.length },
  });
  return serializeEvent(event);
}
