import { Router } from 'express';
import * as regCtrl from '../controllers/registration.controller';
import { verifyJWT } from '../middleware/auth';
import { requireRoles } from '../middleware/rbac';
import { validate } from '../middleware/validate';
import { asyncHandler } from '../utils/asyncHandler';
import { joinTeamSchema, optionalReasonSchema, reasonSchema } from '../validators/schemas';

export const teamsRouter = Router();
teamsRouter.use(verifyJWT);
teamsRouter.get('/mine', requireRoles('student'), asyncHandler(regCtrl.getMyTeams));
teamsRouter.post('/join', requireRoles('student'), validate({ body: joinTeamSchema }), asyncHandler(regCtrl.postJoinTeam));
teamsRouter.get('/:teamId', asyncHandler(regCtrl.getTeam));
teamsRouter.delete('/:teamId/members/:userId', asyncHandler(regCtrl.deleteMember));

export const registrationsRouter = Router();
registrationsRouter.use(verifyJWT);
registrationsRouter.get('/mine', requireRoles('student'), asyncHandler(regCtrl.getMyRegs));
registrationsRouter.get('/:id', asyncHandler(regCtrl.getReg));
registrationsRouter.post(
  '/:id/cancel',
  validate({ body: optionalReasonSchema }),
  asyncHandler(regCtrl.postCancelReg)
);
registrationsRouter.get('/:id/certificate', asyncHandler(regCtrl.getCertificate));

export const waitlistRouter = Router();
waitlistRouter.use(verifyJWT);
waitlistRouter.post('/:entryId/accept', requireRoles('student'), asyncHandler(regCtrl.postAcceptOffer));
waitlistRouter.post('/:entryId/decline', requireRoles('student'), asyncHandler(regCtrl.postDeclineOffer));
waitlistRouter.post(
  '/:entryId/promote',
  requireRoles('club_admin', 'organizer', 'admin'),
  validate({ body: reasonSchema }),
  asyncHandler(regCtrl.postOverridePromote)
);
waitlistRouter.post(
  '/:entryId/bypass',
  requireRoles('club_admin', 'organizer', 'admin'),
  validate({ body: reasonSchema }),
  asyncHandler(regCtrl.postOverrideBypass)
);

export const certificatesRouter = Router();
certificatesRouter.get('/verify/:code', asyncHandler(regCtrl.verifyCertificate));
