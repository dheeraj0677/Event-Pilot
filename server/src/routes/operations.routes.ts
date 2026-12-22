import { Router } from 'express';
import * as opsCtrl from '../controllers/operations.controller';
import { verifyJWT } from '../middleware/auth';
import { requireRoles } from '../middleware/rbac';
import { scanLimiter } from '../middleware/rateLimit';
import { validate } from '../middleware/validate';
import { asyncHandler } from '../utils/asyncHandler';
import {
  attendanceCorrectionSchema,
  evaluationScoreSchema,
  qrScanSchema,
  reasonSchema,
  updateJudgeAssignmentSchema,
  updateVolunteerAssignmentSchema,
} from '../validators/schemas';

export const qrRouter = Router();
qrRouter.use(verifyJWT);
qrRouter.get('/mine', requireRoles('student'), asyncHandler(opsCtrl.getMyQRPasses));
qrRouter.get('/:registrationId', asyncHandler(opsCtrl.getQRPass));

export const attendanceRouter = Router();
attendanceRouter.use(verifyJWT);
attendanceRouter.post(
  '/scan',
  scanLimiter,
  requireRoles('volunteer', 'club_admin', 'organizer', 'admin'),
  validate({ body: qrScanSchema }),
  asyncHandler(opsCtrl.postScanQR)
);
attendanceRouter.patch(
  '/:recordId/correct',
  requireRoles('club_admin', 'organizer', 'admin'),
  validate({ body: attendanceCorrectionSchema }),
  asyncHandler(opsCtrl.patchAttendanceCorrection)
);

export const volunteersRouter = Router();
volunteersRouter.use(verifyJWT);
volunteersRouter.get('/directory', requireRoles('organizer', 'admin'), asyncHandler(opsCtrl.getVolunteerDirectory));
volunteersRouter.patch(
  '/:assignmentId',
  validate({ body: updateVolunteerAssignmentSchema }),
  asyncHandler(opsCtrl.patchVolunteerAssign)
);
volunteersRouter.delete(
  '/:assignmentId',
  requireRoles('organizer', 'admin'),
  asyncHandler(opsCtrl.deleteVolunteerAssign)
);

export const volunteerPortalRouter = Router();
volunteerPortalRouter.use(verifyJWT, requireRoles('volunteer'));
volunteerPortalRouter.get('/assignments', asyncHandler(opsCtrl.getMyVolDuties));
volunteerPortalRouter.patch(
  '/assignments/:assignmentId/status',
  validate({ body: updateVolunteerAssignmentSchema }),
  asyncHandler(opsCtrl.patchVolunteerAssign)
);

export const judgesRouter = Router();
judgesRouter.use(verifyJWT);
judgesRouter.get('/directory', requireRoles('organizer', 'admin'), asyncHandler(opsCtrl.getJudgeDir));
judgesRouter.patch(
  '/:assignmentId',
  requireRoles('organizer', 'admin'),
  validate({ body: updateJudgeAssignmentSchema }),
  asyncHandler(opsCtrl.patchJudgeAssign)
);
judgesRouter.delete(
  '/:assignmentId',
  requireRoles('organizer', 'admin'),
  asyncHandler(opsCtrl.deleteJudgeAssign)
);

export const judgePortalRouter = Router();
judgePortalRouter.use(verifyJWT, requireRoles('judge'));
judgePortalRouter.get('/assignments', asyncHandler(opsCtrl.getMyJudgeAssignmentsList));
judgePortalRouter.get('/events/:eventId/participants', asyncHandler(opsCtrl.getJudgeEventParticipants));
judgePortalRouter.put(
  '/events/:eventId/evaluations/:registrationId',
  validate({ body: evaluationScoreSchema }),
  asyncHandler(opsCtrl.putEvaluation)
);
judgePortalRouter.get('/evaluations/history', asyncHandler(opsCtrl.getJudgeEvalHistory));

export const evaluationsRouter = Router();
evaluationsRouter.use(verifyJWT);
evaluationsRouter.post(
  '/:id/reopen',
  requireRoles('organizer', 'admin'),
  validate({ body: reasonSchema }),
  asyncHandler(opsCtrl.postReopenEvaluation)
);

export const organizerRouter = Router();
organizerRouter.use(verifyJWT, requireRoles('club_admin', 'organizer', 'admin'));
organizerRouter.get('/analytics', asyncHandler(opsCtrl.getOrgStats));

export const notificationsRouter = Router();
notificationsRouter.use(verifyJWT);
notificationsRouter.get('/', asyncHandler(opsCtrl.getNotifications));
notificationsRouter.post('/read-all', asyncHandler(opsCtrl.postReadAllNotifications));
notificationsRouter.patch('/:id/read', asyncHandler(opsCtrl.patchNotificationRead));
