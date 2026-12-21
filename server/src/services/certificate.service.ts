import { Event, IUser, Registration } from '../models';
import { ForbiddenError, NotFoundError } from '../utils/errors';
import { computeLeaderboard } from './evaluation.service';

export async function getCertificateForRegistration(regId: string, actor: IUser) {
  const reg = await Registration.findById(regId)
    .populate('eventId', 'title slug venue eventDate organizerId certificatesEnabled resultsPublished isDemoData')
    .populate('participantId', 'name rollNumber department email')
    .populate('teamId', 'name');
  if (!reg) throw new NotFoundError('Registration not found.');

  const event = reg.eventId as unknown as {
    _id: string;
    title: string;
    slug: string;
    venue: string;
    eventDate: Date;
    organizerId: { equals: (id: unknown) => boolean };
    certificatesEnabled: boolean;
    resultsPublished: boolean;
    isDemoData: boolean;
  };
  const participant = reg.participantId as unknown as { _id: { equals: (id: unknown) => boolean }; name: string; rollNumber?: string; department?: string };

  const allowed =
    participant._id.equals(actor._id) ||
    actor.role === 'admin' ||
    (actor.role === 'organizer' && event.organizerId.equals(actor._id));
  if (!allowed) {
    throw new ForbiddenError('You do not have permission to view this certificate.');
  }

  if (!event.certificatesEnabled || !event.resultsPublished || !reg.certificateCode) {
    throw new NotFoundError('Certificate is not available yet for this registration.');
  }

  const board = await computeLeaderboard(String(event._id));
  const entry = board.entries.find((e) => e.registrationId === String(reg._id));

  return {
    certificateCode: reg.certificateCode,
    issuedAt: board.event.resultsPublishedAt || new Date(),
    participantName: participant.name,
    rollNumber: participant.rollNumber || '',
    department: participant.department || '',
    teamName: (reg.teamId as unknown as { name?: string } | null)?.name || null,
    eventTitle: event.title,
    eventDate: event.eventDate,
    venue: event.venue,
    rank: entry?.rank || null,
    isTied: entry?.isTied || false,
    score: entry?.averageTotal ?? null,
    maxScore: board.maxPossibleScore || null,
    status: reg.status,
    isDemoData: event.isDemoData || reg.isDemoData,
  };
}

export async function verifyCertificateCode(code: string) {
  const clean = code.trim().toUpperCase();
  const reg = await Registration.findOne({ certificateCode: clean })
    .populate('eventId', 'title eventDate venue resultsPublished certificatesEnabled isDemoData')
    .populate('participantId', 'name rollNumber department')
    .populate('teamId', 'name');
  if (!reg) {
    throw new NotFoundError('No verified certificate matches this code.');
  }
  const event = reg.eventId as unknown as { title: string; eventDate: Date; venue: string; resultsPublished: boolean; isDemoData: boolean };
  const participant = reg.participantId as unknown as { name: string; rollNumber?: string; department?: string };
  if (!event.resultsPublished) {
    throw new NotFoundError('Certificate is not yet finalized.');
  }
  return {
    valid: true,
    certificateCode: reg.certificateCode,
    participantName: participant.name,
    teamName: (reg.teamId as unknown as { name?: string } | null)?.name || null,
    eventTitle: event.title,
    eventDate: event.eventDate,
    venue: event.venue,
    isDemoData: event.isDemoData,
  };
}
