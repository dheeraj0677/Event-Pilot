import mongoose from 'mongoose';
import { deletePosterFile, uploadPosterBuffer } from '../config/gridfs';
import { Club, Event, IUser, Registration, User } from '../models';
import { slugify } from '../utils/crypto';
import { BadRequestError, ConflictError, ForbiddenError, NotFoundError } from '../utils/errors';
import { recordAudit } from './audit.service';
import { hashPassword } from './auth.service';
import { serializeEvent } from './event.service';
import { createBulkNotifications } from './notification.service';

export function serializeClub(club: InstanceType<typeof Club>) {
  const obj = club.toObject ? club.toObject() : { ...club };
  return {
    ...obj,
    logoEndpoint: obj.logoFileId ? `/api/v1/clubs/${obj._id}/logo` : obj.logoUrl || null,
  };
}

export async function listPublicClubs(search?: string) {
  const filter: Record<string, unknown> = { status: 'active' };
  if (search?.trim()) {
    const q = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { name: { $regex: q, $options: 'i' } },
      { tagline: { $regex: q, $options: 'i' } },
      { description: { $regex: q, $options: 'i' } },
    ];
  }
  const clubs = await Club.find(filter).sort({ name: 1 }).populate('categoryId', 'name slug colorToken');
  const eventCounts = await Event.aggregate([
    { $match: { status: { $in: ['published', 'registration_open', 'full', 'completed'] }, clubId: { $ne: null } } },
    { $group: { _id: '$clubId', totalEvents: { $sum: 1 }, upcomingEvents: { $sum: { $cond: [{ $in: ['$status', ['published', 'registration_open', 'full']] }, 1, 0] } } } },
  ]);
  const countMap = new Map(eventCounts.map((c) => [String(c._id), c]));

  return clubs.map((club) => {
    const stats = countMap.get(String(club._id)) || { totalEvents: 0, upcomingEvents: 0 };
    return {
      ...serializeClub(club),
      totalEvents: stats.totalEvents,
      upcomingEvents: stats.upcomingEvents,
    };
  });
}

export async function getClubBySlugOrId(slugOrId: string) {
  const filter = mongoose.isValidObjectId(slugOrId) ? { _id: slugOrId } : { slug: slugOrId.toLowerCase() };
  const club = await Club.findOne(filter).populate('categoryId', 'name slug colorToken');
  if (!club) throw new NotFoundError('Club not found.');
  const events = await Event.find({
    clubId: club._id,
    status: { $in: ['published', 'registration_open', 'full', 'completed', 'cancelled'] },
  })
    .sort({ eventDate: 1 })
    .populate('categoryId', 'name slug colorToken');
  return {
    club: serializeClub(club),
    events: events.map(serializeEvent),
  };
}

export async function getMyClubProfile(actor: IUser) {
  if (!actor.clubId) throw new ForbiddenError('No club is linked to this account.');
  const club = await Club.findById(actor.clubId).populate('categoryId', 'name slug colorToken');
  if (!club) throw new NotFoundError('Club profile not found.');
  return serializeClub(club);
}

export async function updateMyClubProfile(
  actor: IUser,
  input: {
    name?: string;
    tagline?: string;
    description?: string;
    instagramHandle?: string;
    websiteUrl?: string;
    logoUrl?: string;
  }
) {
  if (!actor.clubId) throw new ForbiddenError('No club is linked to this account.');
  const club = await Club.findById(actor.clubId);
  if (!club) throw new NotFoundError('Club not found.');
  if (input.name && input.name.trim() !== club.name) {
    const exists = await Club.findOne({ _id: { $ne: club._id }, name: input.name.trim() });
    if (exists) throw new ConflictError('Another club already uses this name.');
    club.name = input.name.trim();
  }
  if (input.tagline !== undefined) club.tagline = input.tagline.trim();
  if (input.description !== undefined) club.description = input.description.trim();
  if (input.instagramHandle !== undefined) club.instagramHandle = input.instagramHandle.trim().replace(/^@/, '');
  if (input.websiteUrl !== undefined) club.websiteUrl = input.websiteUrl.trim();
  if (input.logoUrl !== undefined) club.logoUrl = input.logoUrl.trim();
  await club.save();

  await recordAudit({
    actorId: actor._id,
    actorRole: actor.role,
    action: 'club.profile_updated',
    entityType: 'Club',
    entityId: club._id,
  });

  return serializeClub(club);
}

export async function saveClubLogo(actor: IUser, buffer: Buffer, mimeType: string) {
  if (!actor.clubId) throw new ForbiddenError('No club is linked to this account.');
  const club = await Club.findById(actor.clubId);
  if (!club) throw new NotFoundError('Club not found.');
  const old = club.logoFileId;
  const fileId = await uploadPosterBuffer(buffer, `${club.slug}-logo-${Date.now()}.${mimeType.split('/')[1] || 'png'}`, mimeType);
  club.logoFileId = fileId;
  await club.save();
  if (old) await deletePosterFile(old);
  return serializeClub(club);
}

export async function toggleFollowClub(clubId: string, actor: IUser) {
  const club = await Club.findById(clubId);
  if (!club || club.status !== 'active') throw new NotFoundError('Club not found.');
  const user = await User.findById(actor._id);
  if (!user) throw new NotFoundError('User not found.');
  const exists = user.followedClubIds.some((id) => id.equals(club._id));
  if (exists) {
    user.followedClubIds = user.followedClubIds.filter((id) => !id.equals(club._id));
    club.followersCount = Math.max(0, club.followersCount - 1);
  } else {
    user.followedClubIds.push(club._id);
    club.followersCount += 1;
  }
  await Promise.all([user.save(), club.save()]);
  return { following: !exists, followersCount: club.followersCount };
}

export async function toggleSaveEvent(eventId: string, actor: IUser) {
  const event = await Event.findById(eventId);
  if (!event) throw new NotFoundError('Event not found.');
  const user = await User.findById(actor._id);
  if (!user) throw new NotFoundError('User not found.');
  const exists = user.savedEventIds.some((id) => id.equals(event._id));
  if (exists) {
    user.savedEventIds = user.savedEventIds.filter((id) => !id.equals(event._id));
  } else {
    user.savedEventIds.push(event._id);
  }
  await user.save();
  return { saved: !exists, savedEventIds: user.savedEventIds.map(String) };
}

export async function listSavedEventsAndFollowedClubs(actor: IUser) {
  const user = await User.findById(actor._id).select('savedEventIds followedClubIds');
  if (!user) throw new NotFoundError('User not found.');
  const [savedEvents, followedClubs] = await Promise.all([
    Event.find({ _id: { $in: user.savedEventIds }, status: { $ne: 'draft' } })
      .sort({ eventDate: 1 })
      .populate('categoryId', 'name slug colorToken')
      .populate('clubId', 'name slug logoFileId logoUrl verified'),
    Club.find({ _id: { $in: user.followedClubIds }, status: 'active' }).sort({ name: 1 }),
  ]);
  return {
    savedEvents: savedEvents.map(serializeEvent),
    followedClubs: followedClubs.map(serializeClub),
    savedEventIds: user.savedEventIds.map(String),
    followedClubIds: user.followedClubIds.map(String),
  };
}

export async function adminCreateClubWithAdmin(
  input: {
    name: string;
    officialEmail: string;
    adminName: string;
    password: string;
    tagline?: string;
    description?: string;
    categoryId?: string;
    instagramHandle?: string;
  },
  actor: IUser
) {
  const email = input.officialEmail.toLowerCase().trim();
  if (await Club.exists({ $or: [{ officialEmail: email }, { name: input.name.trim() }] })) {
    throw new ConflictError('A club with this name or official email already exists.');
  }
  if (await User.exists({ email })) {
    throw new ConflictError('A user account with this official email already exists.');
  }

  const baseSlug = slugify(input.name) || 'club';
  let slug = baseSlug;
  let i = 1;
  while (await Club.exists({ slug })) {
    i += 1;
    slug = `${baseSlug}-${i}`;
  }

  const passwordHash = await hashPassword(input.password);
  const club = await Club.create({
    name: input.name.trim(),
    slug,
    officialEmail: email,
    tagline: input.tagline?.trim() || '',
    description: input.description?.trim() || '',
    categoryId: input.categoryId ? new mongoose.Types.ObjectId(input.categoryId) : null,
    instagramHandle: input.instagramHandle?.trim().replace(/^@/, '') || '',
    verified: true,
    status: 'active',
  });

  const clubAdminUser = await User.create({
    name: input.adminName.trim(),
    email,
    passwordHash,
    role: 'club_admin',
    clubId: club._id,
    authProvider: 'both',
    department: input.name.trim(),
    status: 'active',
  });

  club.adminUserIds = [clubAdminUser._id];
  await club.save();

  await recordAudit({
    actorId: actor._id,
    actorRole: actor.role,
    action: 'admin.club_created',
    entityType: 'Club',
    entityId: club._id,
    metadata: { clubName: club.name, officialEmail: email },
  });

  return { club: serializeClub(club), clubAdmin: clubAdminUser.toJSON() };
}

export async function adminListClubs() {
  const clubs = await Club.find({}).sort({ createdAt: -1 }).populate('categoryId', 'name slug').populate('adminUserIds', 'name email status authProvider lastLoginAt');
  const stats = await Event.aggregate([
    { $match: { clubId: { $ne: null } } },
    { $group: { _id: '$clubId', eventsCount: { $sum: 1 }, confirmedTotal: { $sum: '$confirmedSeats' } } },
  ]);
  const map = new Map(stats.map((s) => [String(s._id), s]));
  return clubs.map((c) => {
    const s = map.get(String(c._id)) || { eventsCount: 0, confirmedTotal: 0 };
    return { ...serializeClub(c), eventsCount: s.eventsCount, confirmedTotal: s.confirmedTotal };
  });
}

export async function adminUpdateClubStatus(clubId: string, status: 'active' | 'pending' | 'suspended', actor: IUser) {
  const club = await Club.findById(clubId);
  if (!club) throw new NotFoundError('Club not found.');
  club.status = status;
  await club.save();
  await User.updateMany(
    { clubId: club._id, role: 'club_admin' },
    { $set: { status: status === 'active' ? 'active' : 'suspended' } }
  );
  await recordAudit({
    actorId: actor._id,
    actorRole: actor.role,
    action: 'admin.club_status_changed',
    entityType: 'Club',
    entityId: club._id,
    metadata: { status },
  });
  return serializeClub(club);
}

export async function cloneEventAsDraft(eventId: string, actor: IUser) {
  const src = await Event.findById(eventId);
  if (!src) throw new NotFoundError('Event not found.');
  const base = slugify(`${src.title} copy`);
  let slug = base;
  let n = 1;
  while (await Event.exists({ slug })) {
    n += 1;
    slug = `${base}-${n}`;
  }
  const cloned = await Event.create({
    title: `${src.title} (Copy)`,
    slug,
    description: src.description,
    categoryId: src.categoryId,
    clubId: src.clubId || actor.clubId || null,
    organizerId: actor._id,
    posterUrl: src.posterUrl || '',
    eventDate: new Date(Date.now() + 21 * 86400 * 1000),
    startTime: src.startTime,
    endTime: src.endTime,
    venue: src.venue,
    regOpensAt: new Date(),
    regClosesAt: new Date(Date.now() + 18 * 86400 * 1000),
    maxCapacity: src.maxCapacity,
    capacityUnit: src.capacityUnit,
    participationType: src.participationType,
    minTeamSize: src.minTeamSize,
    maxTeamSize: src.maxTeamSize,
    eligibility: src.eligibility,
    rules: src.rules,
    evaluationType: src.evaluationType,
    informationalFee: src.informationalFee,
    waitlistOfferHours: src.waitlistOfferHours,
    waitlistPolicy: src.waitlistPolicy,
    registrationFormFields: src.registrationFormFields,
    certificatesEnabled: src.certificatesEnabled,
    status: 'draft',
  });
  await recordAudit({
    actorId: actor._id,
    actorRole: actor.role,
    action: 'event.cloned',
    entityType: 'Event',
    entityId: cloned._id,
    eventId: cloned._id,
    metadata: { sourceEventId: String(src._id) },
  });
  return serializeEvent(cloned);
}

export async function postEventAnnouncement(
  eventId: string,
  title: string,
  body: string,
  actor: IUser
) {
  const event = await Event.findById(eventId);
  if (!event) throw new NotFoundError('Event not found.');
  event.announcements.unshift({
    title: title.trim(),
    body: body.trim(),
    createdBy: actor._id,
    createdAt: new Date(),
  });
  await event.save();

  const regs = await Registration.find({
    eventId: event._id,
    status: { $in: ['confirmed', 'waitlisted', 'attended'] },
  }).select('participantId');
  const uniqueUsers = Array.from(new Set(regs.map((r) => String(r.participantId))));
  if (uniqueUsers.length > 0) {
    await createBulkNotifications(
      uniqueUsers.map((uid) => ({
        userId: uid,
        eventId: event._id,
        type: 'event_updated',
        title: `${event.title}: ${title.trim()}`,
        message: body.trim(),
        actionUrl: `/events/${event.slug}`,
      }))
    );
  }
  await recordAudit({
    actorId: actor._id,
    actorRole: actor.role,
    action: 'event.announcement_posted',
    entityType: 'Event',
    entityId: event._id,
    eventId: event._id,
    metadata: { title: title.trim(), notifiedCount: uniqueUsers.length },
  });
  return event.announcements;
}

export async function updateEventRegistrationForm(
  eventId: string,
  fields: Array<{
    id: string;
    type: 'text' | 'textarea' | 'email' | 'phone' | 'number' | 'select' | 'radio' | 'checkbox' | 'boolean';
    label: string;
    placeholder?: string;
    helperText?: string;
    required?: boolean;
    options?: string[];
  }>,
  actor: IUser
) {
  const event = await Event.findById(eventId);
  if (!event) throw new NotFoundError('Event not found.');
  const seenIds = new Set<string>();
  const cleaned = fields.map((f, idx) => {
    const id = f.id.trim().replace(/[^a-zA-Z0-9_-]/g, '_') || `field_${idx + 1}`;
    if (seenIds.has(id)) {
      throw new BadRequestError(`Duplicate field ID "${id}".`);
    }
    seenIds.add(id);
    if (['select', 'radio', 'checkbox'].includes(f.type) && (!f.options || f.options.filter(Boolean).length === 0)) {
      throw new BadRequestError(`Field "${f.label}" requires at least one option.`);
    }
    return {
      id,
      type: f.type,
      label: f.label.trim(),
      placeholder: f.placeholder?.trim() || '',
      helperText: f.helperText?.trim() || '',
      required: Boolean(f.required),
      options: (f.options || []).map((o) => o.trim()).filter(Boolean),
      displayOrder: idx,
    };
  });

  event.registrationFormFields = cleaned;
  await event.save();

  await recordAudit({
    actorId: actor._id,
    actorRole: actor.role,
    action: 'event.form_updated',
    entityType: 'Event',
    entityId: event._id,
    eventId: event._id,
    metadata: { fieldCount: cleaned.length },
  });
  return event.registrationFormFields;
}
