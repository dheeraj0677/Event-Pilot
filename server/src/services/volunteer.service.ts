import { Event, IUser, User, Volunteer, VolunteerAssignment } from '../models';
import { BadRequestError, ConflictError, ForbiddenError, NotFoundError } from '../utils/errors';
import { recordAudit } from './audit.service';
import { createNotification } from './notification.service';

export async function listVolunteerDirectory(search?: string) {
  const userFilter: Record<string, unknown> = { role: 'volunteer', status: 'active' };
  if (search?.trim()) {
    const q = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    userFilter.$or = [{ name: { $regex: q, $options: 'i' } }, { email: { $regex: q, $options: 'i' } }];
  }
  const users = await User.find(userFilter).select('name email department phone');
  const profiles = await Volunteer.find({ userId: { $in: users.map((u) => u._id) } });
  const profMap = new Map(profiles.map((p) => [String(p.userId), p]));
  return users.map((u) => ({
    user: u,
    profile: profMap.get(String(u._id)) || null,
  }));
}

export async function assignVolunteerToEvent(
  eventId: string,
  input: {
    userId: string;
    roleTitle: string;
    dutyStation?: string;
    shiftStart?: string;
    shiftEnd?: string;
    canScanQR?: boolean;
    notes?: string;
  },
  actor: IUser
) {
  const event = await Event.findById(eventId);
  if (!event) throw new NotFoundError('Event not found');
  if (actor.role !== 'admin' && !event.organizerId.equals(actor._id)) {
    throw new ForbiddenError('You can only assign volunteers to your own events.');
  }

  const volUser = await User.findById(input.userId);
  if (!volUser || volUser.role !== 'volunteer' || volUser.status !== 'active') {
    throw new BadRequestError('Selected user must be an active volunteer account.');
  }

  let profile = await Volunteer.findOne({ userId: volUser._id });
  if (!profile) {
    profile = await Volunteer.create({
      userId: volUser._id,
      department: volUser.department || '',
      skills: [],
      isActive: true,
    });
  }

  const exists = await VolunteerAssignment.findOne({ eventId: event._id, volunteerId: profile._id });
  if (exists) {
    throw new ConflictError('This volunteer is already assigned to this event.');
  }

  const assignment = await VolunteerAssignment.create({
    eventId: event._id,
    volunteerId: profile._id,
    userId: volUser._id,
    assignedBy: actor._id,
    roleTitle: input.roleTitle.trim(),
    dutyStation: input.dutyStation?.trim() || 'Main Check-In Desk',
    shiftStart: input.shiftStart?.trim() || '08:30',
    shiftEnd: input.shiftEnd?.trim() || '13:00',
    canScanQR: input.canScanQR !== undefined ? input.canScanQR : true,
    taskStatus: 'assigned',
    notes: input.notes?.trim() || '',
  });

  await createNotification({
    userId: volUser._id,
    eventId: event._id,
    type: 'volunteer_assigned',
    title: `Volunteer Duty: ${event.title}`,
    message: `You were assigned as "${assignment.roleTitle}" at ${assignment.dutyStation} (${assignment.shiftStart}–${assignment.shiftEnd}).`,
    actionUrl: '/volunteer/duties',
  });

  await recordAudit({
    actorId: actor._id,
    actorRole: actor.role,
    action: 'volunteer.assigned',
    entityType: 'VolunteerAssignment',
    entityId: assignment._id,
    eventId: event._id,
    metadata: { volunteerUserId: String(volUser._id), roleTitle: assignment.roleTitle, canScanQR: assignment.canScanQR },
  });

  return assignment.populate([
    { path: 'userId', select: 'name email department phone' },
    { path: 'volunteerId', select: 'skills availabilityNote' },
  ]);
}

export async function listEventVolunteers(eventId: string) {
  return VolunteerAssignment.find({ eventId })
    .sort({ createdAt: -1 })
    .populate('userId', 'name email department phone')
    .populate('volunteerId', 'skills availabilityNote')
    .populate('assignedBy', 'name');
}

export async function updateVolunteerAssignment(
  assignmentId: string,
  input: {
    roleTitle?: string;
    dutyStation?: string;
    shiftStart?: string;
    shiftEnd?: string;
    canScanQR?: boolean;
    taskStatus?: 'assigned' | 'in_progress' | 'completed' | 'cancelled';
    notes?: string;
  },
  actor: IUser
) {
  const assignment = await VolunteerAssignment.findById(assignmentId);
  if (!assignment) throw new NotFoundError('Volunteer assignment not found.');
  const event = await Event.findById(assignment.eventId);
  if (!event) throw new NotFoundError('Event not found.');

  const isOwner = actor.role === 'admin' || (actor.role === 'organizer' && event.organizerId.equals(actor._id));
  const isSelf = assignment.userId.equals(actor._id);

  if (!isOwner && !isSelf) {
    throw new ForbiddenError('You do not have permission to update this assignment.');
  }

  if (isOwner) {
    if (input.roleTitle !== undefined) assignment.roleTitle = input.roleTitle.trim();
    if (input.dutyStation !== undefined) assignment.dutyStation = input.dutyStation.trim();
    if (input.shiftStart !== undefined) assignment.shiftStart = input.shiftStart.trim();
    if (input.shiftEnd !== undefined) assignment.shiftEnd = input.shiftEnd.trim();
    if (input.canScanQR !== undefined) assignment.canScanQR = input.canScanQR;
    if (input.notes !== undefined) assignment.notes = input.notes.trim();
    if (input.taskStatus !== undefined) assignment.taskStatus = input.taskStatus;
  } else {
    // Volunteers can only update their own task progress status
    if (!input.taskStatus || !['in_progress', 'completed'].includes(input.taskStatus)) {
      throw new ForbiddenError('Volunteers may only update task status to in_progress or completed.');
    }
    assignment.taskStatus = input.taskStatus;
  }

  await assignment.save();
  await recordAudit({
    actorId: actor._id,
    actorRole: actor.role,
    action: 'volunteer.assignment_updated',
    entityType: 'VolunteerAssignment',
    entityId: assignment._id,
    eventId: event._id,
    metadata: { taskStatus: assignment.taskStatus, canScanQR: assignment.canScanQR },
  });
  return assignment;
}

export async function removeVolunteerAssignment(assignmentId: string, actor: IUser) {
  const assignment = await VolunteerAssignment.findById(assignmentId);
  if (!assignment) throw new NotFoundError('Volunteer assignment not found.');
  const event = await Event.findById(assignment.eventId);
  if (!event) throw new NotFoundError('Event not found.');
  if (actor.role !== 'admin' && !event.organizerId.equals(actor._id)) {
    throw new ForbiddenError('You can only remove volunteers from your own events.');
  }
  await VolunteerAssignment.deleteOne({ _id: assignment._id });
  await recordAudit({
    actorId: actor._id,
    actorRole: actor.role,
    action: 'volunteer.removed',
    entityType: 'VolunteerAssignment',
    entityId: assignmentId,
    eventId: event._id,
  });
}

export async function listMyVolunteerAssignments(userId: string) {
  return VolunteerAssignment.find({ userId })
    .sort({ createdAt: -1 })
    .populate('eventId', 'title slug venue eventDate startTime endTime status confirmedSeats maxCapacity');
}
