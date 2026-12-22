import { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { Event, JudgeAssignment, UserRole, VolunteerAssignment } from '../models';
import { BadRequestError, ForbiddenError, NotFoundError, UnauthorizedError } from '../utils/errors';

export function requireRoles(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(new UnauthorizedError());
    }
    if (!roles.includes(req.user.role)) {
      return next(new ForbiddenError('Insufficient role permissions for this resource'));
    }
    next();
  };
}

export async function loadAndAuthorizeEventOwner(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw new UnauthorizedError();
    const eventId = req.params.eventId || req.params.id;
    if (!eventId || !mongoose.isValidObjectId(eventId)) {
      throw new BadRequestError('Invalid event ID', 'INVALID_ID');
    }
    const event = await Event.findById(eventId);
    if (!event) {
      throw new NotFoundError('Event not found');
    }
    if (req.user.role === 'admin') {
      return next();
    }
    if (
      req.user.role === 'club_admin' &&
      event.clubId &&
      req.user.clubId &&
      event.clubId.equals(req.user.clubId)
    ) {
      return next();
    }
    if (
      (req.user.role === 'organizer' || req.user.role === 'club_admin') &&
      event.organizerId.equals(req.user._id)
    ) {
      return next();
    }
    throw new ForbiddenError('You can only manage events owned by your club.');
  } catch (err) {
    next(err);
  }
}

export function requireEventStaffOrOwner(options: {
  allowVolunteer?: boolean;
  requireScannerPermission?: boolean;
  allowJudge?: boolean;
}) {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) throw new UnauthorizedError();
      const eventId = req.params.eventId || req.body?.eventId || req.params.id;
      if (!eventId || !mongoose.isValidObjectId(eventId)) {
        throw new BadRequestError('Invalid event ID', 'INVALID_ID');
      }
      const event = await Event.findById(eventId);
      if (!event) throw new NotFoundError('Event not found');

      if (req.user.role === 'admin') return next();
      if (req.user.role === 'organizer' && event.organizerId.equals(req.user._id)) return next();

      if (options.allowVolunteer && req.user.role === 'volunteer') {
        const assignment = await VolunteerAssignment.findOne({
          eventId: event._id,
          userId: req.user._id,
          taskStatus: { $in: ['assigned', 'in_progress'] },
        });
        if (!assignment) {
          throw new ForbiddenError('You are not actively assigned to this event');
        }
        if (options.requireScannerPermission && !assignment.canScanQR) {
          throw new ForbiddenError('QR check-in scanner permission is not enabled for your assignment');
        }
        return next();
      }

      if (options.allowJudge && req.user.role === 'judge') {
        const assignment = await JudgeAssignment.findOne({
          eventId: event._id,
          userId: req.user._id,
        });
        if (!assignment) {
          throw new ForbiddenError('You are not assigned as a judge for this event');
        }
        return next();
      }

      throw new ForbiddenError('You do not have access to this event resource');
    } catch (err) {
      next(err);
    }
  };
}
