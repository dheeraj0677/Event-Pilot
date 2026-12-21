import { Request, Response } from 'express';
import { getAdminAnalytics } from '../services/analytics.service';
import {
  createCategory,
  deleteOrDeactivateCategory,
  listCategories,
  updateCategory,
} from '../services/category.service';
import { listManagedEvents } from '../services/event.service';
import {
  adminCreateUser,
  getUserDetail,
  listAuditLogs,
  listUsers,
  updateUserRole,
  updateUserStatus,
} from '../services/user.service';
import { sendSuccess } from '../utils/response';

export async function getCategories(req: Request, res: Response) {
  const includeInactive = req.user?.role === 'admin' && req.query.includeInactive === 'true';
  const items = await listCategories(includeInactive);
  sendSuccess(res, items);
}

export async function postCategory(req: Request, res: Response) {
  const cat = await createCategory(req.body, { _id: String(req.user!._id), role: req.user!.role });
  sendSuccess(res, cat, 201);
}

export async function patchCategory(req: Request, res: Response) {
  const cat = await updateCategory(req.params.id, req.body, {
    _id: String(req.user!._id),
    role: req.user!.role,
  });
  sendSuccess(res, cat);
}

export async function deleteCategory(req: Request, res: Response) {
  const result = await deleteOrDeactivateCategory(req.params.id, {
    _id: String(req.user!._id),
    role: req.user!.role,
  });
  sendSuccess(res, result);
}

export async function getUsers(req: Request, res: Response) {
  const result = await listUsers(req.query as Record<string, string>);
  sendSuccess(res, result.items, 200, result.meta);
}

export async function postUser(req: Request, res: Response) {
  const user = await adminCreateUser(req.body, { _id: String(req.user!._id), role: req.user!.role });
  sendSuccess(res, user.toJSON(), 201);
}

export async function getUser(req: Request, res: Response) {
  const result = await getUserDetail(req.params.id);
  sendSuccess(res, result);
}

export async function patchUserStatus(req: Request, res: Response) {
  const user = await updateUserStatus(req.params.id, req.body.status, req.body.reason, {
    _id: String(req.user!._id),
    role: req.user!.role,
  });
  sendSuccess(res, user.toJSON());
}

export async function patchUserRole(req: Request, res: Response) {
  const user = await updateUserRole(req.params.id, req.body.role, {
    _id: String(req.user!._id),
    role: req.user!.role,
  });
  sendSuccess(res, user.toJSON());
}

export async function getAllEvents(req: Request, res: Response) {
  const result = await listManagedEvents(req.user!, req.query as Record<string, string>);
  sendSuccess(res, result.items, 200, result.meta);
}

export async function getAuditLogs(req: Request, res: Response) {
  const result = await listAuditLogs(req.query as Record<string, string>);
  sendSuccess(res, result.items, 200, result.meta);
}

export async function getPlatformAnalytics(_req: Request, res: Response) {
  const data = await getAdminAnalytics();
  sendSuccess(res, data);
}
