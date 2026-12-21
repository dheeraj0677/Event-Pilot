import mongoose from 'mongoose';
import {
  Evaluation,
  EvaluationCriterion,
  Event,
  IUser,
  JudgeAssignment,
  Registration,
} from '../models';
import { BadRequestError, ConflictError, ForbiddenError, NotFoundError } from '../utils/errors';
import { recordAudit } from './audit.service';
import { createBulkNotifications } from './notification.service';

export async function getEventCriteria(eventId: string) {
  const event = await Event.findById(eventId).select('tieBreakerCriterionIds resultsPublished evaluationType');
  if (!event) throw new NotFoundError('Event not found');
  const criteria = await EvaluationCriterion.find({ eventId }).sort({ displayOrder: 1, createdAt: 1 });
  const maxTotal = criteria.reduce((acc, c) => acc + c.maxMarks, 0);
  return {
    criteria,
    maxTotal,
    tieBreakerCriterionIds: event.tieBreakerCriterionIds || [],
  };
}

export async function replaceEventCriteria(
  eventId: string,
  input: {
    criteria: Array<{
      name: string;
      description?: string;
      maxMarks: number;
      weight?: number;
      displayOrder?: number;
    }>;
    tieBreakerCriterionNames?: string[];
  },
  actor: IUser
) {
  const event = await Event.findById(eventId);
  if (!event) throw new NotFoundError('Event not found');
  if (actor.role !== 'admin' && !event.organizerId.equals(actor._id)) {
    throw new ForbiddenError('You can only configure evaluation criteria for your own events.');
  }

  const submittedEvals = await Evaluation.countDocuments({ eventId: event._id, status: 'submitted' });
  if (submittedEvals > 0) {
    throw new ConflictError(
      'Cannot modify evaluation criteria after judges have submitted evaluations.'
    );
  }

  const names = new Set<string>();
  for (const c of input.criteria) {
    const key = c.name.trim().toLowerCase();
    if (names.has(key)) {
      throw new BadRequestError(`Duplicate criterion name: "${c.name}".`);
    }
    names.add(key);
  }

  await EvaluationCriterion.deleteMany({ eventId: event._id });
  const created = await EvaluationCriterion.insertMany(
    input.criteria.map((c, idx) => ({
      eventId: event._id,
      name: c.name.trim(),
      description: c.description?.trim() || '',
      maxMarks: c.maxMarks,
      weight: c.weight ?? 1,
      displayOrder: c.displayOrder ?? idx,
    }))
  );

  const byName = new Map(created.map((c) => [c.name.toLowerCase(), c._id]));
  const tieBreakerIds: mongoose.Types.ObjectId[] = [];
  if (input.tieBreakerCriterionNames?.length) {
    for (const nm of input.tieBreakerCriterionNames) {
      const id = byName.get(nm.trim().toLowerCase());
      if (id && !tieBreakerIds.some((x) => x.equals(id))) {
        tieBreakerIds.push(id);
      }
    }
  }
  event.tieBreakerCriterionIds = tieBreakerIds;
  await event.save();

  await recordAudit({
    actorId: actor._id,
    actorRole: actor.role,
    action: 'evaluation.criteria_updated',
    entityType: 'Event',
    entityId: event._id,
    eventId: event._id,
    metadata: { criteriaCount: created.length, tieBreakerCount: tieBreakerIds.length },
  });

  return {
    criteria: created,
    maxTotal: created.reduce((sum, c) => sum + c.maxMarks, 0),
    tieBreakerCriterionIds: tieBreakerIds,
  };
}

export async function updateTieBreakerConfig(
  eventId: string,
  tieBreakerCriterionIds: string[],
  actor: IUser
) {
  const event = await Event.findById(eventId);
  if (!event) throw new NotFoundError('Event not found');
  if (actor.role !== 'admin' && !event.organizerId.equals(actor._id)) {
    throw new ForbiddenError('Only the event organizer or admin can configure tie-breaking rules.');
  }
  const criteria = await EvaluationCriterion.find({ eventId: event._id });
  const validIds = new Set(criteria.map((c) => String(c._id)));
  const ordered: mongoose.Types.ObjectId[] = [];
  for (const id of tieBreakerCriterionIds) {
    if (!validIds.has(id)) {
      throw new BadRequestError(`Criterion ${id} does not belong to this event.`);
    }
    if (!ordered.some((o) => String(o) === id)) {
      ordered.push(new mongoose.Types.ObjectId(id));
    }
  }
  event.tieBreakerCriterionIds = ordered;
  await event.save();

  await recordAudit({
    actorId: actor._id,
    actorRole: actor.role,
    action: 'evaluation.tiebreaker_updated',
    entityType: 'Event',
    entityId: event._id,
    eventId: event._id,
    metadata: { tieBreakerCriterionIds: ordered.map(String) },
  });

  return event.tieBreakerCriterionIds;
}

export async function listJudgeParticipants(eventId: string, actor: IUser) {
  const assignment = await JudgeAssignment.findOne({ eventId, userId: actor._id });
  if (!assignment) {
    throw new ForbiddenError('You are not assigned as a judge for this event.');
  }

  const filter: Record<string, unknown> = {
    eventId: new mongoose.Types.ObjectId(eventId),
    status: { $in: ['attended', 'confirmed'] },
  };
  if (assignment.assignedRegistrationIds.length > 0) {
    filter._id = { $in: assignment.assignedRegistrationIds };
  }

  const [regs, criteria, evals] = await Promise.all([
    Registration.find(filter)
      .sort({ createdAt: 1 })
      .populate('participantId', 'name email rollNumber department')
      .populate('teamId', 'name inviteCode'),
    EvaluationCriterion.find({ eventId }).sort({ displayOrder: 1 }),
    Evaluation.find({ eventId, judgeUserId: actor._id }),
  ]);

  const evalMap = new Map(evals.map((e) => [String(e.registrationId), e]));

  return {
    criteria,
    participants: regs.map((r) => ({
      registration: r,
      evaluation: evalMap.get(String(r._id)) || null,
    })),
  };
}

export async function submitOrSaveEvaluation(
  eventId: string,
  registrationId: string,
  input: {
    scores: Array<{ criterionId: string; score: number; comment?: string }>;
    overallFeedback?: string;
    submit: boolean;
  },
  actor: IUser
) {
  const assignment = await JudgeAssignment.findOne({ eventId, userId: actor._id });
  if (!assignment) {
    throw new ForbiddenError('You are not assigned to judge this event.');
  }

  if (
    assignment.assignedRegistrationIds.length > 0 &&
    !assignment.assignedRegistrationIds.some((id) => String(id) === registrationId)
  ) {
    throw new ForbiddenError('This participant/team is not allocated to you.');
  }

  const event = await Event.findById(eventId);
  if (!event) throw new NotFoundError('Event not found');
  if (event.resultsPublished) {
    throw new ConflictError('Results are already published and evaluations are frozen.');
  }

  const reg = await Registration.findOne({ _id: registrationId, eventId });
  if (!reg || !['confirmed', 'attended'].includes(reg.status)) {
    throw new BadRequestError('Only confirmed or attended registrations can be evaluated.');
  }

  const criteria = await EvaluationCriterion.find({ eventId }).sort({ displayOrder: 1 });
  if (!criteria.length) {
    throw new BadRequestError('Organizer has not configured evaluation criteria yet.');
  }

  const criteriaMap = new Map(criteria.map((c) => [String(c._id), c]));
  const maxPossibleScore = criteria.reduce((sum, c) => sum + c.maxMarks, 0);

  const normalizedScores: Array<{ criterionId: mongoose.Types.ObjectId; score: number; comment: string }> = [];
  const seen = new Set<string>();
  let totalScore = 0;

  for (const s of input.scores) {
    const crit = criteriaMap.get(s.criterionId);
    if (!crit) {
      throw new BadRequestError(`Unknown evaluation criterion: ${s.criterionId}`);
    }
    if (seen.has(s.criterionId)) {
      throw new BadRequestError(`Duplicate score provided for criterion "${crit.name}".`);
    }
    if (s.score < 0 || s.score > crit.maxMarks) {
      throw new BadRequestError(
        `Score for "${crit.name}" must be between 0 and ${crit.maxMarks}.`
      );
    }
    seen.add(s.criterionId);
    normalizedScores.push({
      criterionId: crit._id,
      score: Math.round(s.score * 100) / 100,
      comment: s.comment?.trim() || '',
    });
    totalScore += s.score;
  }

  if (input.submit && seen.size !== criteria.length) {
    throw new BadRequestError('Please provide a score for every evaluation criterion before submitting.');
  }

  totalScore = Math.round(totalScore * 100) / 100;

  let evaluation = await Evaluation.findOne({
    eventId,
    judgeUserId: actor._id,
    registrationId,
  });

  if (evaluation && evaluation.status === 'submitted') {
    throw new ConflictError(
      'This evaluation has been submitted and locked. Ask the organizer to reopen it if a revision is needed.',
      'EVALUATION_LOCKED'
    );
  }

  const nextStatus = input.submit ? 'submitted' : 'draft';
  const action = input.submit ? 'submitted' : 'saved_draft';

  if (!evaluation) {
    evaluation = await Evaluation.create({
      eventId: event._id,
      judgeAssignmentId: assignment._id,
      judgeUserId: actor._id,
      registrationId: reg._id,
      scores: normalizedScores,
      totalScore,
      maxPossibleScore,
      overallFeedback: input.overallFeedback?.trim() || '',
      status: nextStatus,
      submittedAt: input.submit ? new Date() : null,
      history: [
        {
          version: 1,
          action,
          actorId: actor._id,
          totalScore,
          scoresSnapshot: normalizedScores,
          at: new Date(),
        },
      ],
    });
  } else {
    evaluation.scores = normalizedScores;
    evaluation.totalScore = totalScore;
    evaluation.maxPossibleScore = maxPossibleScore;
    evaluation.overallFeedback = input.overallFeedback?.trim() || '';
    evaluation.status = nextStatus;
    if (input.submit) evaluation.submittedAt = new Date();
    evaluation.history.push({
      version: evaluation.history.length + 1,
      action,
      actorId: actor._id,
      totalScore,
      scoresSnapshot: normalizedScores,
      at: new Date(),
    });
    await evaluation.save();
  }

  if (input.submit) {
    await JudgeAssignment.updateOne({ _id: assignment._id }, { $set: { status: 'active' } });
    await recordAudit({
      actorId: actor._id,
      actorRole: actor.role,
      action: 'evaluation.submitted',
      entityType: 'Evaluation',
      entityId: evaluation._id,
      eventId: event._id,
      metadata: { registrationId, totalScore, maxPossibleScore },
    });
  }

  return evaluation;
}

export async function reopenEvaluation(evaluationId: string, reason: string, actor: IUser) {
  const evaluation = await Evaluation.findById(evaluationId);
  if (!evaluation) throw new NotFoundError('Evaluation not found');
  const event = await Event.findById(evaluation.eventId);
  if (!event) throw new NotFoundError('Event not found');
  if (actor.role !== 'admin' && !event.organizerId.equals(actor._id)) {
    throw new ForbiddenError('Only the event organizer or admin can reopen a locked evaluation.');
  }
  if (event.resultsPublished) {
    throw new ConflictError('Cannot reopen evaluations after final results are published.');
  }
  if (evaluation.status !== 'submitted') {
    throw new BadRequestError('Only submitted evaluations can be reopened.');
  }

  evaluation.status = 'reopened';
  evaluation.history.push({
    version: evaluation.history.length + 1,
    action: 'reopened',
    actorId: actor._id,
    reason: reason.trim(),
    totalScore: evaluation.totalScore,
    scoresSnapshot: evaluation.scores,
    at: new Date(),
  });
  await evaluation.save();

  await recordAudit({
    actorId: actor._id,
    actorRole: actor.role,
    action: 'evaluation.reopened',
    entityType: 'Evaluation',
    entityId: evaluation._id,
    eventId: event._id,
    metadata: { reason: reason.trim(), previousTotal: evaluation.totalScore },
  });

  return evaluation;
}

export async function listJudgeHistory(userId: string) {
  return Evaluation.find({ judgeUserId: userId, status: 'submitted' })
    .sort({ submittedAt: -1 })
    .populate('eventId', 'title slug eventDate')
    .populate({
      path: 'registrationId',
      select: 'registrationCode participantId teamId participationType',
      populate: [
        { path: 'participantId', select: 'name rollNumber' },
        { path: 'teamId', select: 'name' },
      ],
    });
}

export async function listEventEvaluations(eventId: string) {
  return Evaluation.find({ eventId })
    .sort({ updatedAt: -1 })
    .populate('judgeUserId', 'name email')
    .populate({
      path: 'registrationId',
      select: 'registrationCode participationType participantId teamId status',
      populate: [
        { path: 'participantId', select: 'name email rollNumber' },
        { path: 'teamId', select: 'name' },
      ],
    });
}

export interface LeaderboardEntry {
  rank: number;
  isTied: boolean;
  resolvedByTieBreaker: boolean;
  tieBreakerNote: string;
  registrationId: string;
  registrationCode: string;
  participationType: string;
  displayName: string;
  rollNumber?: string;
  teamName?: string;
  judgesCount: number;
  averageTotal: number;
  maxPossibleScore: number;
  criterionAverages: Array<{ criterionId: string; name: string; maxMarks: number; avgScore: number }>;
}

export async function computeLeaderboard(eventId: string) {
  const event = await Event.findById(eventId);
  if (!event) throw new NotFoundError('Event not found');

  const [criteria, evals] = await Promise.all([
    EvaluationCriterion.find({ eventId: event._id }).sort({ displayOrder: 1 }),
    Evaluation.find({ eventId: event._id, status: 'submitted' }).populate({
      path: 'registrationId',
      select: 'registrationCode participationType participantId teamId status',
      populate: [
        { path: 'participantId', select: 'name rollNumber' },
        { path: 'teamId', select: 'name' },
      ],
    }),
  ]);

  const maxPossibleScore = criteria.reduce((sum, c) => sum + c.maxMarks, 0);
  const grouped = new Map<string, typeof evals>();
  for (const ev of evals) {
    const key = String((ev.registrationId as unknown as { _id: mongoose.Types.ObjectId })._id);
    const list = grouped.get(key) || [];
    list.push(ev);
    grouped.set(key, list);
  }

  const rawRows: Array<Omit<LeaderboardEntry, 'rank' | 'isTied' | 'resolvedByTieBreaker' | 'tieBreakerNote'>> = [];

  for (const [regId, regEvals] of grouped.entries()) {
    const reg = regEvals[0].registrationId as unknown as {
      registrationCode: string;
      participationType: string;
      participantId?: { name: string; rollNumber?: string };
      teamId?: { name: string };
    };
    const count = regEvals.length;
    const avgTotal = Math.round((regEvals.reduce((s, e) => s + e.totalScore, 0) / count) * 100) / 100;

    const criterionAverages = criteria.map((c) => {
      const vals = regEvals
        .map((e) => e.scores.find((sc) => String(sc.criterionId) === String(c._id))?.score)
        .filter((v): v is number => v !== undefined);
      const avgScore = vals.length
        ? Math.round((vals.reduce((s, v) => s + v, 0) / vals.length) * 100) / 100
        : 0;
      return {
        criterionId: String(c._id),
        name: c.name,
        maxMarks: c.maxMarks,
        avgScore,
      };
    });

    rawRows.push({
      registrationId: regId,
      registrationCode: reg.registrationCode,
      participationType: reg.participationType,
      displayName: reg.teamId?.name || reg.participantId?.name || 'Participant',
      rollNumber: reg.participantId?.rollNumber,
      teamName: reg.teamId?.name,
      judgesCount: count,
      averageTotal: avgTotal,
      maxPossibleScore,
      criterionAverages,
    });
  }

  const tieBreakerIds = (event.tieBreakerCriterionIds || []).map(String);
  const criteriaById = new Map(criteria.map((c) => [String(c._id), c]));

  const compareRows = (a: (typeof rawRows)[number], b: (typeof rawRows)[number]) => {
    if (b.averageTotal !== a.averageTotal) return b.averageTotal - a.averageTotal;
    for (const cid of tieBreakerIds) {
      const sa = a.criterionAverages.find((x) => x.criterionId === cid)?.avgScore ?? 0;
      const sb = b.criterionAverages.find((x) => x.criterionId === cid)?.avgScore ?? 0;
      if (sb !== sa) return sb - sa;
    }
    return a.displayName.localeCompare(b.displayName);
  };

  rawRows.sort(compareRows);

  const entries: LeaderboardEntry[] = [];
  let unresolvedTieCount = 0;

  for (let i = 0; i < rawRows.length; i++) {
    const row = rawRows[i];
    if (i === 0) {
      entries.push({
        ...row,
        rank: 1,
        isTied: false,
        resolvedByTieBreaker: false,
        tieBreakerNote: '',
      });
      continue;
    }

    const prev = entries[i - 1];
    if (row.averageTotal === prev.averageTotal) {
      let brokenBy: string | null = null;
      for (const cid of tieBreakerIds) {
        const sa = prev.criterionAverages.find((x) => x.criterionId === cid)?.avgScore ?? 0;
        const sb = row.criterionAverages.find((x) => x.criterionId === cid)?.avgScore ?? 0;
        if (sa !== sb) {
          brokenBy = criteriaById.get(cid)?.name || 'Tie-breaker criterion';
          break;
        }
      }
      if (brokenBy) {
        entries.push({
          ...row,
          rank: i + 1,
          isTied: false,
          resolvedByTieBreaker: true,
          tieBreakerNote: `Separated via tie-breaker: ${brokenBy}`,
        });
        prev.resolvedByTieBreaker = true;
      } else {
        // Exact tie remains unresolved — assign joint standard competition rank! Never invent a winner.
        prev.isTied = true;
        entries.push({
          ...row,
          rank: prev.rank,
          isTied: true,
          resolvedByTieBreaker: false,
          tieBreakerNote: tieBreakerIds.length
            ? 'Still tied after configured tie-breaker criteria'
            : 'No tie-breaker criterion configured',
        });
      }
    } else {
      entries.push({
        ...row,
        rank: i + 1,
        isTied: false,
        resolvedByTieBreaker: false,
        tieBreakerNote: '',
      });
    }
  }

  unresolvedTieCount = entries.filter((e) => e.isTied).length;

  return {
    event: {
      _id: event._id,
      title: event.title,
      slug: event.slug,
      resultsPublished: event.resultsPublished,
      resultsPublishedAt: event.resultsPublishedAt,
      tieBreakerCriterionIds: tieBreakerIds,
      isDemoData: event.isDemoData,
    },
    criteria,
    maxPossibleScore,
    hasUnresolvedTies: unresolvedTieCount > 0,
    unresolvedTieCount,
    entries,
  };
}

export async function publishEventResults(
  eventId: string,
  acknowledgeJointRanks: boolean,
  actor: IUser
) {
  const event = await Event.findById(eventId);
  if (!event) throw new NotFoundError('Event not found');
  if (actor.role !== 'admin' && !event.organizerId.equals(actor._id)) {
    throw new ForbiddenError('You can only publish results for your own events.');
  }

  const board = await computeLeaderboard(eventId);
  if (!board.entries.length) {
    throw new BadRequestError('Cannot publish results before at least one evaluation is submitted.');
  }
  if (board.hasUnresolvedTies && !acknowledgeJointRanks) {
    throw new ConflictError(
      'Unresolved tie(s) detected on the leaderboard. Configure tie-breaker criteria or explicitly acknowledge joint rankings before publishing.',
      'UNRESOLVED_TIES',
      { unresolvedTieCount: board.unresolvedTieCount }
    );
  }

  event.resultsPublished = true;
  event.resultsPublishedAt = new Date();
  await event.save();

  // Generate certificate codes for eligible attended/ranked registrations if enabled
  if (event.certificatesEnabled) {
    const eligibleRegs = await Registration.find({
      eventId: event._id,
      status: { $in: ['attended', 'confirmed'] },
      certificateCode: null,
    });
    for (const r of eligibleRegs) {
      r.certificateCode = `CERT-${r.registrationCode}`;
      await r.save();
    }
  }

  const regs = await Registration.find({
    eventId: event._id,
    status: { $in: ['confirmed', 'attended'] },
  }).select('participantId');
  const userIds = Array.from(new Set(regs.map((r) => String(r.participantId))));

  await createBulkNotifications(
    userIds.map((uid) => ({
      userId: uid,
      eventId: event._id,
      type: 'results_published',
      title: `Results Published: ${event.title}`,
      message: `Official results and rankings for "${event.title}" are now live!`,
      actionUrl: `/events/${event.slug}/leaderboard`,
    }))
  );

  await recordAudit({
    actorId: actor._id,
    actorRole: actor.role,
    action: 'results.published',
    entityType: 'Event',
    entityId: event._id,
    eventId: event._id,
    metadata: {
      entriesCount: board.entries.length,
      hasUnresolvedTies: board.hasUnresolvedTies,
      acknowledgeJointRanks,
    },
  });

  return computeLeaderboard(eventId);
}
