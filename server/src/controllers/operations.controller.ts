import { Request, Response } from 'express';
import {
  exportAttendanceCsv,
  exportRegistrationsCsv,
  exportResultsCsv,
  getEventAnalytics,
  getOrganizerAnalytics,
} from '../services/analytics.service';
import {
  correctAttendanceRecord,
  getEventAttendance,
  manualCheckIn,
  scanQRCodeCheckIn,
  searchEventParticipantsForCheckIn,
} from '../services/attendance.service';
import {
  getEventCriteria,
  listEventEvaluations,
  listJudgeHistory,
  listJudgeParticipants,
  publishEventResults,
  reopenEvaluation,
  replaceEventCriteria,
  submitOrSaveEvaluation,
  updateTieBreakerConfig,
} from '../services/evaluation.service';
import {
  assignJudgeToEvent,
  listEventJudges,
  listJudgeDirectory,
  listMyJudgeAssignments,
  removeJudgeAssignment,
  updateJudgeAssignment,
} from '../services/judge.service';
import {
  listUserNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../services/notification.service';
import { getQRPassForParticipant, listMyQRPasses } from '../services/qr.service';
import {
  assignVolunteerToEvent,
  listEventVolunteers,
  listMyVolunteerAssignments,
  listVolunteerDirectory,
  removeVolunteerAssignment,
  updateVolunteerAssignment,
} from '../services/volunteer.service';
import { Event } from '../models';
import { ForbiddenError, NotFoundError } from '../utils/errors';
import { sendSuccess } from '../utils/response';

// QR & Attendance
export async function getMyQRPasses(req: Request, res: Response) {
  const data = await listMyQRPasses(req.user!._id);
  sendSuccess(res, data);
}

export async function getQRPass(req: Request, res: Response) {
  const data = await getQRPassForParticipant(req.params.registrationId, req.user!);
  sendSuccess(res, data);
}

export async function postScanQR(req: Request, res: Response) {
  const data = await scanQRCodeCheckIn(req.body.eventId, req.body.token, req.user!);
  sendSuccess(res, data);
}

export async function getAttendanceSearch(req: Request, res: Response) {
  const data = await searchEventParticipantsForCheckIn(
    req.params.eventId,
    String(req.query.q || ''),
    req.user!
  );
  sendSuccess(res, data);
}

export async function postManualCheckIn(req: Request, res: Response) {
  const data = await manualCheckIn(req.params.eventId, req.body.registrationId, req.body.note, req.user!);
  sendSuccess(res, data);
}

export async function getAttendance(req: Request, res: Response) {
  const data = await getEventAttendance(req.params.eventId);
  sendSuccess(res, data);
}

export async function patchAttendanceCorrection(req: Request, res: Response) {
  const data = await correctAttendanceRecord(
    req.params.recordId,
    req.body.status,
    req.body.reason,
    req.user!
  );
  sendSuccess(res, data);
}

// Volunteers
export async function getVolunteerDirectory(req: Request, res: Response) {
  const data = await listVolunteerDirectory(String(req.query.search || ''));
  sendSuccess(res, data);
}

export async function getEventVols(req: Request, res: Response) {
  const data = await listEventVolunteers(req.params.eventId);
  sendSuccess(res, data);
}

export async function postAssignVolunteer(req: Request, res: Response) {
  const data = await assignVolunteerToEvent(req.params.eventId, req.body, req.user!);
  sendSuccess(res, data, 201);
}

export async function patchVolunteerAssign(req: Request, res: Response) {
  const data = await updateVolunteerAssignment(req.params.assignmentId, req.body, req.user!);
  sendSuccess(res, data);
}

export async function deleteVolunteerAssign(req: Request, res: Response) {
  await removeVolunteerAssignment(req.params.assignmentId, req.user!);
  sendSuccess(res, { removed: true });
}

export async function getMyVolDuties(req: Request, res: Response) {
  const data = await listMyVolunteerAssignments(String(req.user!._id));
  sendSuccess(res, data);
}

// Judges & Evaluations
export async function getJudgeDir(req: Request, res: Response) {
  const data = await listJudgeDirectory(String(req.query.search || ''));
  sendSuccess(res, data);
}

export async function getEventJudgesList(req: Request, res: Response) {
  const data = await listEventJudges(req.params.eventId);
  sendSuccess(res, data);
}

export async function postAssignJudge(req: Request, res: Response) {
  const data = await assignJudgeToEvent(req.params.eventId, req.body, req.user!);
  sendSuccess(res, data, 201);
}

export async function patchJudgeAssign(req: Request, res: Response) {
  const data = await updateJudgeAssignment(req.params.assignmentId, req.body, req.user!);
  sendSuccess(res, data);
}

export async function deleteJudgeAssign(req: Request, res: Response) {
  await removeJudgeAssignment(req.params.assignmentId, req.user!);
  sendSuccess(res, { removed: true });
}

export async function getCriteria(req: Request, res: Response) {
  const event = await Event.findById(req.params.eventId).select('resultsPublished organizerId');
  if (!event) throw new NotFoundError('Event not found');
  if (!event.resultsPublished && !req.user) {
    throw new ForbiddenError('Criteria are only visible publicly once results are published.');
  }
  const data = await getEventCriteria(req.params.eventId);
  sendSuccess(res, data);
}

export async function putCriteria(req: Request, res: Response) {
  const data = await replaceEventCriteria(req.params.eventId, req.body, req.user!);
  sendSuccess(res, data);
}

export async function putTieBreaker(req: Request, res: Response) {
  const data = await updateTieBreakerConfig(
    req.params.eventId,
    req.body.tieBreakerCriterionIds,
    req.user!
  );
  sendSuccess(res, { tieBreakerCriterionIds: data });
}

export async function getMyJudgeAssignmentsList(req: Request, res: Response) {
  const data = await listMyJudgeAssignments(String(req.user!._id));
  sendSuccess(res, data);
}

export async function getJudgeEventParticipants(req: Request, res: Response) {
  const data = await listJudgeParticipants(req.params.eventId, req.user!);
  sendSuccess(res, data);
}

export async function putEvaluation(req: Request, res: Response) {
  const data = await submitOrSaveEvaluation(
    req.params.eventId,
    req.params.registrationId,
    req.body,
    req.user!
  );
  sendSuccess(res, data);
}

export async function postReopenEvaluation(req: Request, res: Response) {
  const data = await reopenEvaluation(req.params.id, req.body.reason, req.user!);
  sendSuccess(res, data);
}

export async function getJudgeEvalHistory(req: Request, res: Response) {
  const data = await listJudgeHistory(String(req.user!._id));
  sendSuccess(res, data);
}

export async function getEventEvals(req: Request, res: Response) {
  const data = await listEventEvaluations(req.params.eventId);
  sendSuccess(res, data);
}

export async function postPublishResults(req: Request, res: Response) {
  const data = await publishEventResults(
    req.params.eventId,
    req.body.acknowledgeJointRanks,
    req.user!
  );
  sendSuccess(res, data);
}

// Analytics & CSV Exports
export async function getEventStats(req: Request, res: Response) {
  const data = await getEventAnalytics(req.params.eventId, req.user!);
  sendSuccess(res, data);
}

export async function getOrgStats(req: Request, res: Response) {
  const data = await getOrganizerAnalytics(req.user!._id);
  sendSuccess(res, data);
}

export async function downloadRegsCsv(req: Request, res: Response) {
  const { filename, csv } = await exportRegistrationsCsv(req.params.eventId);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(csv);
}

export async function downloadAttendanceCsv(req: Request, res: Response) {
  const { filename, csv } = await exportAttendanceCsv(req.params.eventId);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(csv);
}

export async function downloadResultsCsv(req: Request, res: Response) {
  const { filename, csv } = await exportResultsCsv(req.params.eventId);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(csv);
}

// Notifications
export async function getNotifications(req: Request, res: Response) {
  const data = await listUserNotifications(String(req.user!._id), req.query as Record<string, string>);
  sendSuccess(res, { items: data.items, unreadCount: data.unreadCount }, 200, data.meta);
}

export async function patchNotificationRead(req: Request, res: Response) {
  const data = await markNotificationRead(String(req.user!._id), req.params.id);
  sendSuccess(res, data);
}

export async function postReadAllNotifications(req: Request, res: Response) {
  const data = await markAllNotificationsRead(String(req.user!._id));
  sendSuccess(res, data);
}
