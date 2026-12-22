import { Router } from 'express';
import authRoutes from './auth.routes';
import { adminRouter, categoriesRouter } from './admin.routes';
import {
  adminClubsRouter,
  clubPortalRouter,
  clubsRouter,
  eventHubRouter,
  studentLibraryRouter,
} from './club.routes';
import eventRoutes from './event.routes';
import {
  certificatesRouter,
  registrationsRouter,
  teamsRouter,
  waitlistRouter,
} from './registration.routes';
import {
  attendanceRouter,
  evaluationsRouter,
  judgePortalRouter,
  judgesRouter,
  notificationsRouter,
  organizerRouter,
  qrRouter,
  volunteerPortalRouter,
  volunteersRouter,
} from './operations.routes';

const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  res.json({
    success: true,
    data: {
      service: 'eventpilot-api',
      status: 'ok',
      timestamp: new Date().toISOString(),
    },
  });
});

apiRouter.use('/auth', authRoutes);
apiRouter.use('/categories', categoriesRouter);
apiRouter.use('/clubs', clubsRouter);
apiRouter.use('/club', clubPortalRouter);
apiRouter.use('/student/library', studentLibraryRouter);
apiRouter.use('/admin/clubs', adminClubsRouter);
apiRouter.use('/admin', adminRouter);
apiRouter.use('/events', eventHubRouter);
apiRouter.use('/events', eventRoutes);
apiRouter.use('/teams', teamsRouter);
apiRouter.use('/registrations', registrationsRouter);
apiRouter.use('/waitlist', waitlistRouter);
apiRouter.use('/certificates', certificatesRouter);
apiRouter.use('/qr-passes', qrRouter);
apiRouter.use('/attendance', attendanceRouter);
apiRouter.use('/volunteers', volunteersRouter);
apiRouter.use('/volunteer', volunteerPortalRouter);
apiRouter.use('/judges', judgesRouter);
apiRouter.use('/judge', judgePortalRouter);
apiRouter.use('/evaluations', evaluationsRouter);
apiRouter.use('/organizer', organizerRouter);
apiRouter.use('/notifications', notificationsRouter);

export default apiRouter;
