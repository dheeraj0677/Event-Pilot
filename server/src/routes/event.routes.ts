import { Router } from 'express';
import * as eventCtrl from '../controllers/event.controller';
import * as regCtrl from '../controllers/registration.controller';
import * as opsCtrl from '../controllers/operations.controller';
import { optionalAuth, verifyJWT } from '../middleware/auth';
import { loadAndAuthorizeEventOwner, requireEventStaffOrOwner, requireRoles } from '../middleware/rbac';
import { posterUpload } from '../middleware/upload';
import { validate } from '../middleware/validate';
import { asyncHandler } from '../utils/asyncHandler';
import {
  assignJudgeSchema,
  assignVolunteerSchema,
  createEventSchema,
  createTeamSchema,
  criteriaSchema,
  eventStatusSchema,
  manualCheckInSchema,
  publishResultsSchema,
  registerEventSchema,
  tieBreakerSchema,
  updateEventSchema,
} from '../validators/schemas';

const router = Router();

// Public event listing & owned events listing (must precede /:id!)
router.get('/', asyncHandler(eventCtrl.getPublicEvents));
router.get('/mine', verifyJWT, requireRoles('club_admin', 'organizer', 'admin'), asyncHandler(eventCtrl.getMyEvents));
router.post(
  '/',
  verifyJWT,
  requireRoles('club_admin', 'organizer', 'admin'),
  validate({ body: createEventSchema }),
  asyncHandler(eventCtrl.postEvent)
);

// Single event detail & mutations
router.get('/:id', optionalAuth, asyncHandler(eventCtrl.getEvent));
router.patch(
  '/:id',
  verifyJWT,
  requireRoles('club_admin', 'organizer', 'admin'),
  loadAndAuthorizeEventOwner,
  validate({ body: updateEventSchema }),
  asyncHandler(eventCtrl.patchEvent)
);
router.patch(
  '/:id/status',
  verifyJWT,
  requireRoles('club_admin', 'organizer', 'admin'),
  loadAndAuthorizeEventOwner,
  validate({ body: eventStatusSchema }),
  asyncHandler(eventCtrl.patchEventStatus)
);
router.delete(
  '/:id',
  verifyJWT,
  requireRoles('club_admin', 'organizer', 'admin'),
  loadAndAuthorizeEventOwner,
  asyncHandler(eventCtrl.deleteEvent)
);
router.post(
  '/:id/poster',
  verifyJWT,
  requireRoles('club_admin', 'organizer', 'admin'),
  loadAndAuthorizeEventOwner,
  posterUpload.single('poster'),
  asyncHandler(eventCtrl.uploadPoster)
);
router.get('/:id/poster', asyncHandler(eventCtrl.streamPoster));
router.get('/:id/leaderboard', optionalAuth, asyncHandler(eventCtrl.getLeaderboard));

// Event-scoped Teams
router.post(
  '/:eventId/teams',
  verifyJWT,
  requireRoles('student'),
  validate({ body: createTeamSchema }),
  asyncHandler(regCtrl.postTeam)
);

// Event-scoped Registrations & Waitlist
router.post(
  '/:eventId/registrations',
  verifyJWT,
  requireRoles('student'),
  validate({ body: registerEventSchema }),
  asyncHandler(regCtrl.postRegister)
);
router.get(
  '/:eventId/registrations',
  verifyJWT,
  requireRoles('club_admin', 'organizer', 'admin'),
  loadAndAuthorizeEventOwner,
  asyncHandler(regCtrl.getEventRegs)
);
router.get(
  '/:eventId/waitlist',
  verifyJWT,
  requireRoles('club_admin', 'organizer', 'admin'),
  loadAndAuthorizeEventOwner,
  asyncHandler(regCtrl.getWaitlist)
);

// Event-scoped Attendance
router.get(
  '/:eventId/attendance/search',
  verifyJWT,
  requireEventStaffOrOwner({ allowVolunteer: true, requireScannerPermission: true }),
  asyncHandler(opsCtrl.getAttendanceSearch)
);
router.post(
  '/:eventId/attendance/manual',
  verifyJWT,
  requireEventStaffOrOwner({ allowVolunteer: true, requireScannerPermission: true }),
  validate({ body: manualCheckInSchema }),
  asyncHandler(opsCtrl.postManualCheckIn)
);
router.get(
  '/:eventId/attendance',
  verifyJWT,
  requireEventStaffOrOwner({ allowVolunteer: true }),
  asyncHandler(opsCtrl.getAttendance)
);

// Event-scoped Volunteers
router.get(
  '/:eventId/volunteers',
  verifyJWT,
  requireRoles('organizer', 'admin'),
  loadAndAuthorizeEventOwner,
  asyncHandler(opsCtrl.getEventVols)
);
router.post(
  '/:eventId/volunteers',
  verifyJWT,
  requireRoles('organizer', 'admin'),
  loadAndAuthorizeEventOwner,
  validate({ body: assignVolunteerSchema }),
  asyncHandler(opsCtrl.postAssignVolunteer)
);

// Event-scoped Judges, Criteria, Evaluations & Publishing
router.get(
  '/:eventId/judges',
  verifyJWT,
  requireRoles('organizer', 'admin'),
  loadAndAuthorizeEventOwner,
  asyncHandler(opsCtrl.getEventJudgesList)
);
router.post(
  '/:eventId/judges',
  verifyJWT,
  requireRoles('organizer', 'admin'),
  loadAndAuthorizeEventOwner,
  validate({ body: assignJudgeSchema }),
  asyncHandler(opsCtrl.postAssignJudge)
);
router.get('/:eventId/criteria', optionalAuth, asyncHandler(opsCtrl.getCriteria));
router.put(
  '/:eventId/criteria',
  verifyJWT,
  requireRoles('organizer', 'admin'),
  loadAndAuthorizeEventOwner,
  validate({ body: criteriaSchema }),
  asyncHandler(opsCtrl.putCriteria)
);
router.put(
  '/:eventId/tie-breaker',
  verifyJWT,
  requireRoles('organizer', 'admin'),
  loadAndAuthorizeEventOwner,
  validate({ body: tieBreakerSchema }),
  asyncHandler(opsCtrl.putTieBreaker)
);
router.get(
  '/:eventId/evaluations',
  verifyJWT,
  requireRoles('organizer', 'admin'),
  loadAndAuthorizeEventOwner,
  asyncHandler(opsCtrl.getEventEvals)
);
router.post(
  '/:eventId/results/publish',
  verifyJWT,
  requireRoles('organizer', 'admin'),
  loadAndAuthorizeEventOwner,
  validate({ body: publishResultsSchema }),
  asyncHandler(opsCtrl.postPublishResults)
);

// Event-scoped Analytics & CSV Exports
router.get(
  '/:eventId/analytics',
  verifyJWT,
  requireRoles('club_admin', 'organizer', 'admin'),
  loadAndAuthorizeEventOwner,
  asyncHandler(opsCtrl.getEventStats)
);
router.get(
  '/:eventId/export/registrations.csv',
  verifyJWT,
  requireRoles('club_admin', 'organizer', 'admin'),
  loadAndAuthorizeEventOwner,
  asyncHandler(opsCtrl.downloadRegsCsv)
);
router.get(
  '/:eventId/export/attendance.csv',
  verifyJWT,
  requireRoles('club_admin', 'organizer', 'admin'),
  loadAndAuthorizeEventOwner,
  asyncHandler(opsCtrl.downloadAttendanceCsv)
);
router.get(
  '/:eventId/export/results.csv',
  verifyJWT,
  requireRoles('club_admin', 'organizer', 'admin'),
  loadAndAuthorizeEventOwner,
  asyncHandler(opsCtrl.downloadResultsCsv)
);

export default router;
