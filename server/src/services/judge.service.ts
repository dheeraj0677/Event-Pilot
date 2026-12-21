import mongoose from 'mongoose';
import { Evaluation, Event, IUser, Judge, JudgeAssignment, User } from '../models';
import { BadRequestError, ConflictError, ForbiddenError, NotFoundError } from '../utils/errors';
import { recordAudit } from './audit.service';
import { createNotification } from './notification.service';

export async function listJudgeDirectory(search?: string) {
  const userFilter: Record<string, unknown> = { role: 'judge', status: 'active' };
  if (search?.trim()) {
    const q = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    userFilter.$or = [{ name: { $regex: q, $options: 'i' } }, { email: { $regex: q, $options: 'i' } }];
  }
  const users = await User.find(userFilter).select('name email department');
  const profiles = await Judge.find({ userId: { $in: users.map((u) => u._id) } });
  const profMap = new Map(profiles.map((p) => [String(p.userId), p]));
  return users.map((u) => ({
    user: u,
    profile: profMap.get(String(u._id)) || null,
  }));
}

export async function assignJudgeToEvent(
  eventId: string,
  input: {
    userId: string;
    assignedRegistrationIds?: string[];
    notes?: string;
  },
  actor: IUser
) {
  const event = await Event.findById(eventId);
  if (!event) throw new NotFoundError('Event not found');
  if (actor.role !== 'admin' && !event.organizerId.equals(actor._id)) {
    throw new ForbiddenError('You can only assign judges to your own events.');
  }

  const judgeUser = await User.findById(input.userId);
  if (!judgeUser || judgeUser.role !== 'judge' || judgeUser.status !== 'active') {
    throw new BadRequestError('Selected user must be an active judge account.');
  }

  let profile = await Judge.findOne({ userId: judgeUser._id });
  if (!profile) {
    profile = await Judge.create({
      userId: judgeUser._id,
      affiliation: judgeUser.department || 'VIT-AP University',
      expertise: [],
      isActive: true,
    });
  }

  const exists = await JudgeAssignment.findOne({ eventId: event._id, judgeId: profile._id });
  if (exists) {
    throw new ConflictError('This judge is already assigned to this event.');
  }

  const assignment = await JudgeAssignment.create({
    eventId: event._id,
    judgeId: profile._id,
    userId: judgeUser._id,
    assignedBy: actor._id,
    assignedRegistrationIds: (input.assignedRegistrationIds || []).map((id) => new mongoose.Types.ObjectId(id)),
    status: 'assigned',
    notes: input.notes?.trim() || '',
  });

  await createNotification({
    userId: judgeUser._id,
    eventId: event._id,
    type: 'judge_assigned',
    title: `Judge Assignment: ${event.title}`,
    message: `You have been assigned to evaluate submissions for "${event.title}".`,
    actionUrl: '/judge/events',
  });

  await recordAudit({
    actorId: actor._id,
    actorRole: actor.role,
    action: 'judge.assigned',
    entityType: 'JudgeAssignment',
    entityId: assignment._id,
    eventId: event._id,
    metadata: { judgeUserId: String(judgeUser._id) },
  });

  return assignment.populate([
    { path: 'userId', select: 'name email department' },
    { path: 'judgeId', select: 'expertise affiliation designation' },
  ]);
}

export async function listEventJudges(eventId: string) {
  const assignments = await JudgeAssignment.find({ eventId })
    .sort({ createdAt: -1 })
    .populate('userId', 'name email department')
    .populate('judgeId', 'expertise affiliation designation');

  const counts = await Evaluation.aggregate([
    { $match: { eventId: new mongoose.Types.ObjectId(eventId), status: 'submitted' } },
    { $group: { _id: '$judgeAssignmentId', submittedCount: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((c) => [String(c._id), c.submittedCount]));

  return assignments.map((a) => ({
    ...a.toObject(),
    submittedEvaluationsCount: countMap.get(String(a._id)) || 0,
  }));
}

export async function updateJudgeAssignment(
  assignmentId: string,
  input: { assignedRegistrationIds?: string[]; notes?: string; status?: 'assigned' | 'active' | 'completed' },
  actor: IUser
) {
  const assignment = await JudgeAssignment.findById(assignmentId);
  if (!assignment) throw new NotFoundError('Judge assignment not found.');
  const event = await Event.findById(assignment.eventId);
  if (!event) throw new NotFoundError('Event not found.');
  if (actor.role !== 'admin' && !event.organizerId.equals(actor._id)) {
    throw new ForbiddenError('You can only manage judges for your own events.');
  }
  if (input.assignedRegistrationIds !== undefined) {
    assignment.assignedRegistrationIds = input.assignedRegistrationIds.map((id) => new mongoose.Types.ObjectId(id));
  }
  if (input.notes !== undefined) assignment.notes = input.notes.trim();
  if (input.status !== undefined) assignment.status = input.status;
  await assignment.save();
  return assignment;
}

export async function removeJudgeAssignment(assignmentId: string, actor: IUser) {
  const assignment = await JudgeAssignment.findById(assignmentId);
  if (!assignment) throw new NotFoundError('Judge assignment not found.');
  const event = await Event.findById(assignment.eventId);
  if (!event) throw new NotFoundError('Event not found.');
  if (actor.role !== 'admin' && !event.organizerId.equals(actor._id)) {
    throw new ForbiddenError('You can only remove judges from your own events.');
  }
  const submitted = await Evaluation.countDocuments({
    judgeAssignmentId: assignment._id,
    status: 'submitted',
  });
  if (submitted > 0 && actor.role !== 'admin') {
    throw new ConflictError(
      'Cannot remove a judge who already has submitted evaluations. Contact an administrator.'
    );
  }
  await JudgeAssignment.deleteOne({ _id: assignment._id });
  await recordAudit({
    actorId: actor._id,
    actorRole: actor.role,
    action: 'judge.removed',
    entityType: 'JudgeAssignment',
    entityId: assignmentId,
    eventId: event._id,
  });
}

export async function listMyJudgeAssignments(userId: string) {
  const assignments = await JudgeAssignment.find({ userId })
    .sort({ createdAt: -1 })
    .populate('eventId', 'title slug venue eventDate status evaluationType resultsPublished');

  const result = await Promise.all(
    assignments.map(async (a) => {
      const submittedCount = await Evaluation.countDocuments({
        judgeAssignmentId: a._id,
        status: 'submitted',
      });
      const draftCount = await Evaluation.countDocuments({
        judgeAssignmentId: a._id,
        status: { $in: ['draft', 'reopened'] },
      });
      return {
        ...a.toObject(),
        submittedCount,
        draftCount,
      };
    })
  );
  return result;
}
