import { Request, Response } from 'express';
import { openPosterDownloadStream } from '../config/gridfs';
import { Event } from '../models';
import { detectImageMimeFromMagicBytes } from '../middleware/upload';
import { computeLeaderboard } from '../services/evaluation.service';
import {
  createEvent,
  deleteDraftEvent,
  getEventByIdOrSlug,
  listManagedEvents,
  listPublicEvents,
  saveEventPoster,
  transitionEventStatus,
  updateEvent,
} from '../services/event.service';
import { BadRequestError, ForbiddenError, NotFoundError } from '../utils/errors';
import { sendSuccess } from '../utils/response';

export async function getPublicEvents(req: Request, res: Response) {
  const result = await listPublicEvents(req.query as Record<string, string>);
  sendSuccess(res, result.items, 200, result.meta);
}

export async function getMyEvents(req: Request, res: Response) {
  const result = await listManagedEvents(req.user!, req.query as Record<string, string>);
  sendSuccess(res, result.items, 200, result.meta);
}

export async function getEvent(req: Request, res: Response) {
  const event = await getEventByIdOrSlug(req.params.id, req.user);
  sendSuccess(res, event);
}

export async function postEvent(req: Request, res: Response) {
  const event = await createEvent(req.body, req.user!);
  sendSuccess(res, event, 201);
}

export async function patchEvent(req: Request, res: Response) {
  const event = await updateEvent(req.params.id, req.body, req.user!);
  sendSuccess(res, event);
}

export async function patchEventStatus(req: Request, res: Response) {
  const event = await transitionEventStatus(req.params.id, req.body.status, req.body.reason, req.user!);
  sendSuccess(res, event);
}

export async function deleteEvent(req: Request, res: Response) {
  await deleteDraftEvent(req.params.id, req.user!);
  sendSuccess(res, { deleted: true });
}

export async function uploadPoster(req: Request, res: Response) {
  if (!req.file) {
    throw new BadRequestError('Poster image file is required.', 'FILE_MISSING');
  }
  const detectedMime = detectImageMimeFromMagicBytes(req.file.buffer);
  if (!detectedMime) {
    throw new BadRequestError(
      'Uploaded file content is not a valid PNG, JPEG, or WebP image.',
      'INVALID_IMAGE_CONTENT'
    );
  }
  const event = await saveEventPoster(
    req.params.id,
    req.file.buffer,
    req.file.originalname,
    detectedMime,
    req.user!
  );
  sendSuccess(res, event);
}

export async function streamPoster(req: Request, res: Response) {
  const event = await Event.findById(req.params.id).select('posterFileId');
  if (!event || !event.posterFileId) {
    throw new NotFoundError('Poster not found.');
  }
  try {
    const { stream, contentType } = await openPosterDownloadStream(event.posterFileId);
    res.setHeader('Content-Type', contentType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    stream.pipe(res);
  } catch {
    throw new NotFoundError('Poster binary missing.');
  }
}

export async function getLeaderboard(req: Request, res: Response) {
  const event = await Event.findById(req.params.id).select('resultsPublished organizerId');
  if (!event) throw new NotFoundError('Event not found.');

  const isPrivileged =
    req.user &&
    (req.user.role === 'admin' ||
      (req.user.role === 'organizer' && event.organizerId.equals(req.user._id)) ||
      req.user.role === 'judge');

  if (!event.resultsPublished && !isPrivileged) {
    throw new ForbiddenError('Results for this event have not been published yet.');
  }

  const board = await computeLeaderboard(req.params.id);
  sendSuccess(res, board);
}
