import { Router } from 'express';
import { openPosterDownloadStream } from '../config/gridfs';
import { Club, Event } from '../models';
import { verifyJWT } from '../middleware/auth';
import { loadAndAuthorizeEventOwner, requireRoles } from '../middleware/rbac';
import { detectImageMimeFromMagicBytes, posterUpload } from '../middleware/upload';
import {
  adminCreateClubWithAdmin,
  adminListClubs,
  adminUpdateClubStatus,
  cloneEventAsDraft,
  getClubBySlugOrId,
  getMyClubProfile,
  listPublicClubs,
  listSavedEventsAndFollowedClubs,
  postEventAnnouncement,
  saveClubLogo,
  toggleFollowClub,
  toggleSaveEvent,
  updateEventRegistrationForm,
  updateMyClubProfile,
} from '../services/club.service';
import { generateEventExport } from '../services/export.service';
import { asyncHandler } from '../utils/asyncHandler';
import { BadRequestError, NotFoundError } from '../utils/errors';
import { sendSuccess } from '../utils/response';

// Public Clubs directory & student follow
export const clubsRouter = Router();
clubsRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const items = await listPublicClubs(String(req.query.search || ''));
    sendSuccess(res, items);
  })
);
clubsRouter.get(
  '/:id/logo',
  asyncHandler(async (req, res) => {
    const club = await Club.findById(req.params.id).select('logoFileId');
    if (!club || !club.logoFileId) throw new NotFoundError('Logo not found.');
    const { stream, contentType } = await openPosterDownloadStream(club.logoFileId);
    res.setHeader('Content-Type', contentType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    stream.pipe(res);
  })
);
clubsRouter.get(
  '/:slug',
  asyncHandler(async (req, res) => {
    const data = await getClubBySlugOrId(req.params.slug);
    sendSuccess(res, data);
  })
);
clubsRouter.post(
  '/:clubId/follow',
  verifyJWT,
  requireRoles('student'),
  asyncHandler(async (req, res) => {
    const data = await toggleFollowClub(req.params.clubId, req.user!);
    sendSuccess(res, data);
  })
);

// Authenticated Club Admin self-profile & logo
export const clubPortalRouter = Router();
clubPortalRouter.use(verifyJWT, requireRoles('club_admin', 'admin'));
clubPortalRouter.get(
  '/profile',
  asyncHandler(async (req, res) => {
    const data = await getMyClubProfile(req.user!);
    sendSuccess(res, data);
  })
);
clubPortalRouter.patch(
  '/profile',
  asyncHandler(async (req, res) => {
    const data = await updateMyClubProfile(req.user!, req.body || {});
    sendSuccess(res, data);
  })
);
clubPortalRouter.post(
  '/logo',
  posterUpload.single('logo'),
  asyncHandler(async (req, res) => {
    if (!req.file) throw new BadRequestError('Logo image file is required.');
    const mime = detectImageMimeFromMagicBytes(req.file.buffer);
    if (!mime) throw new BadRequestError('Only valid PNG, JPEG, or WebP logos are allowed.');
    const data = await saveClubLogo(req.user!, req.file.buffer, mime);
    sendSuccess(res, data);
  })
);
clubPortalRouter.get(
  '/analytics',
  asyncHandler(async (req, res) => {
    const filter = req.user!.role === 'admin' ? {} : { clubId: req.user!.clubId };
    const events = await Event.find(filter).sort({ eventDate: -1 });
    const now = new Date();
    const totalRegistrations = events.reduce((s, e) => s + e.confirmedSeats, 0);
    const totalCapacity = events.reduce((s, e) => s + e.maxCapacity, 0);
    sendSuccess(res, {
      containsDemoData: events.some((e) => e.isDemoData),
      kpis: {
        totalEvents: events.length,
        upcomingEvents: events.filter((e) => e.eventDate >= now && ['published', 'registration_open', 'full'].includes(e.status)).length,
        completedEvents: events.filter((e) => e.status === 'completed').length,
        confirmedParticipants: totalRegistrations,
        waitlistedParticipants: events.reduce((s, e) => s + e.heldSeats, 0),
        capacityUtilization: totalCapacity > 0 ? Math.round((totalRegistrations / totalCapacity) * 1000) / 10 : 0,
      },
      eventWise: events.map((e) => ({
        _id: e._id,
        title: e.title,
        slug: e.slug,
        status: e.status,
        eventDate: e.eventDate,
        confirmedSeats: e.confirmedSeats,
        maxCapacity: e.maxCapacity,
        utilization: e.maxCapacity > 0 ? Math.round((e.confirmedSeats / e.maxCapacity) * 100) : 0,
        formFieldsCount: e.registrationFormFields?.length || 0,
        isDemoData: e.isDemoData,
      })),
    });
  })
);

// Student saved events & followed clubs
export const studentLibraryRouter = Router();
studentLibraryRouter.use(verifyJWT, requireRoles('student'));
studentLibraryRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const data = await listSavedEventsAndFollowedClubs(req.user!);
    sendSuccess(res, data);
  })
);

// Campus Admin Club management
export const adminClubsRouter = Router();
adminClubsRouter.use(verifyJWT, requireRoles('admin'));
adminClubsRouter.get(
  '/',
  asyncHandler(async (_req, res) => {
    const data = await adminListClubs();
    sendSuccess(res, data);
  })
);
adminClubsRouter.post(
  '/',
  asyncHandler(async (req, res) => {
    const data = await adminCreateClubWithAdmin(req.body, req.user!);
    sendSuccess(res, data, 201);
  })
);
adminClubsRouter.patch(
  '/:id/status',
  asyncHandler(async (req, res) => {
    const data = await adminUpdateClubStatus(req.params.id, req.body.status, req.user!);
    sendSuccess(res, data);
  })
);

// Event extensions: save bookmark, custom form builder, clone, announcement, multi-format export
export const eventHubRouter = Router();
eventHubRouter.post(
  '/:eventId/save',
  verifyJWT,
  requireRoles('student'),
  asyncHandler(async (req, res) => {
    const data = await toggleSaveEvent(req.params.eventId, req.user!);
    sendSuccess(res, data);
  })
);
eventHubRouter.put(
  '/:eventId/form',
  verifyJWT,
  requireRoles('club_admin', 'organizer', 'admin'),
  loadAndAuthorizeEventOwner,
  asyncHandler(async (req, res) => {
    const fields = Array.isArray(req.body?.fields) ? req.body.fields : [];
    const data = await updateEventRegistrationForm(req.params.eventId, fields, req.user!);
    sendSuccess(res, data);
  })
);
eventHubRouter.post(
  '/:eventId/clone',
  verifyJWT,
  requireRoles('club_admin', 'organizer', 'admin'),
  loadAndAuthorizeEventOwner,
  asyncHandler(async (req, res) => {
    const data = await cloneEventAsDraft(req.params.eventId, req.user!);
    sendSuccess(res, data, 201);
  })
);
eventHubRouter.post(
  '/:eventId/announcements',
  verifyJWT,
  requireRoles('club_admin', 'organizer', 'admin'),
  loadAndAuthorizeEventOwner,
  asyncHandler(async (req, res) => {
    const title = String(req.body?.title || '').trim();
    const body = String(req.body?.body || '').trim();
    if (title.length < 2 || body.length < 3) {
      throw new BadRequestError('Announcement title and message are required.');
    }
    const data = await postEventAnnouncement(req.params.eventId, title, body, req.user!);
    sendSuccess(res, data, 201);
  })
);
eventHubRouter.post(
  '/:eventId/export',
  verifyJWT,
  requireRoles('club_admin', 'organizer', 'admin'),
  loadAndAuthorizeEventOwner,
  asyncHandler(async (req, res) => {
    const format = ['csv', 'xlsx', 'pdf'].includes(req.body?.format) ? req.body.format : 'xlsx';
    const status = typeof req.body?.status === 'string' ? req.body.status : 'all';
    const columns = Array.isArray(req.body?.columns) ? req.body.columns.map(String) : undefined;
    const { filename, contentType, buffer } = await generateEventExport(req.params.eventId, {
      format,
      status,
      columns,
    });
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(buffer);
  })
);
