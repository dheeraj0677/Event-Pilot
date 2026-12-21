import { Router } from 'express';
import * as adminCtrl from '../controllers/admin.controller';
import { optionalAuth, verifyJWT } from '../middleware/auth';
import { requireRoles } from '../middleware/rbac';
import { validate } from '../middleware/validate';
import { asyncHandler } from '../utils/asyncHandler';
import {
  adminCreateUserSchema,
  categorySchema,
  userRoleSchema,
  userStatusSchema,
} from '../validators/schemas';

export const categoriesRouter = Router();
categoriesRouter.get('/', optionalAuth, asyncHandler(adminCtrl.getCategories));
categoriesRouter.post(
  '/',
  verifyJWT,
  requireRoles('admin'),
  validate({ body: categorySchema }),
  asyncHandler(adminCtrl.postCategory)
);
categoriesRouter.patch(
  '/:id',
  verifyJWT,
  requireRoles('admin'),
  validate({ body: categorySchema.partial() }),
  asyncHandler(adminCtrl.patchCategory)
);
categoriesRouter.delete('/:id', verifyJWT, requireRoles('admin'), asyncHandler(adminCtrl.deleteCategory));

export const adminRouter = Router();
adminRouter.use(verifyJWT, requireRoles('admin'));
adminRouter.get('/users', asyncHandler(adminCtrl.getUsers));
adminRouter.post('/users', validate({ body: adminCreateUserSchema }), asyncHandler(adminCtrl.postUser));
adminRouter.get('/users/:id', asyncHandler(adminCtrl.getUser));
adminRouter.patch('/users/:id/status', validate({ body: userStatusSchema }), asyncHandler(adminCtrl.patchUserStatus));
adminRouter.patch('/users/:id/role', validate({ body: userRoleSchema }), asyncHandler(adminCtrl.patchUserRole));
adminRouter.get('/events', asyncHandler(adminCtrl.getAllEvents));
adminRouter.get('/audit-logs', asyncHandler(adminCtrl.getAuditLogs));
adminRouter.get('/analytics', asyncHandler(adminCtrl.getPlatformAnalytics));
