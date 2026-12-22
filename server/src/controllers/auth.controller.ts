import { Request, Response } from 'express';
import { JudgeAssignment, Registration, User, VolunteerAssignment } from '../models';
import { REFRESH_COOKIE_NAME } from '../middleware/auth';
import { issueCsrfCookie } from '../middleware/csrf';
import {
  authenticateUser,
  authenticateWithGoogle,
  clearSessionCookies,
  hashPassword,
  issueSession,
  registerStudent,
  revokeAllUserSessions,
  revokeRefreshFamily,
  rotateRefreshToken,
  verifyPassword,
} from '../services/auth.service';
import { BadRequestError, UnauthorizedError } from '../utils/errors';
import { sendSuccess } from '../utils/response';

export async function getCsrf(_req: Request, res: Response) {
  const csrfToken = issueCsrfCookie(res);
  sendSuccess(res, { csrfToken });
}

export async function register(req: Request, res: Response) {
  const user = await registerStudent(req.body, {
    ip: req.ip,
    userAgent: req.headers['user-agent'],
  });
  const { csrfToken } = await issueSession(res, user, req.headers['user-agent']);
  sendSuccess(res, { user: user.toJSON(), csrfToken }, 201);
}

export async function login(req: Request, res: Response) {
  const user = await authenticateUser(req.body.email, req.body.password, {
    ip: req.ip,
    userAgent: req.headers['user-agent'],
  });
  const { csrfToken } = await issueSession(res, user, req.headers['user-agent']);
  sendSuccess(res, { user: user.toJSON(), csrfToken });
}

export async function googleLogin(req: Request, res: Response) {
  const portal = req.body.portal === 'club' ? 'club' : 'student';
  const user = await authenticateWithGoogle(req.body.idToken, portal, {
    ip: req.ip,
    userAgent: req.headers['user-agent'],
  });
  const { csrfToken } = await issueSession(res, user, req.headers['user-agent']);
  sendSuccess(res, { user: user.toJSON(), csrfToken });
}

export async function refresh(req: Request, res: Response) {
  const rawRefresh = req.cookies?.[REFRESH_COOKIE_NAME];
  const user = await rotateRefreshToken(res, rawRefresh, req.headers['user-agent']);
  sendSuccess(res, { user: user.toJSON() });
}

export async function logout(req: Request, res: Response) {
  await revokeRefreshFamily(req.cookies?.[REFRESH_COOKIE_NAME]);
  clearSessionCookies(res);
  sendSuccess(res, { loggedOut: true });
}

export async function me(req: Request, res: Response) {
  const user = req.user!;
  const [regCount, volunteerCount, judgeCount] = await Promise.all([
    Registration.countDocuments({ participantId: user._id }),
    VolunteerAssignment.countDocuments({ userId: user._id }),
    JudgeAssignment.countDocuments({ userId: user._id }),
  ]);
  sendSuccess(res, {
    user: user.toJSON(),
    summary: {
      registrationsCount: regCount,
      volunteerAssignmentsCount: volunteerCount,
      judgeAssignmentsCount: judgeCount,
    },
  });
}

export async function updateMe(req: Request, res: Response) {
  const user = await User.findById(req.user!._id);
  if (!user) throw new UnauthorizedError();
  const { name, department, rollNumber, phone, bio } = req.body;
  if (name !== undefined) user.name = name;
  if (department !== undefined) user.department = department;
  if (rollNumber !== undefined) user.rollNumber = rollNumber ? rollNumber.toUpperCase() : undefined;
  if (phone !== undefined) user.phone = phone;
  if (bio !== undefined) user.bio = bio;
  await user.save();
  sendSuccess(res, { user: user.toJSON() });
}

export async function changePassword(req: Request, res: Response) {
  const user = await User.findById(req.user!._id).select('+passwordHash');
  if (!user || !user.passwordHash) {
    throw new BadRequestError('Password login is not enabled on this account yet.', 'INVALID_CURRENT_PASSWORD');
  }
  const ok = await verifyPassword(req.body.currentPassword, user.passwordHash);
  if (!ok) {
    throw new BadRequestError('Current password is incorrect.', 'INVALID_CURRENT_PASSWORD');
  }
  user.passwordHash = await hashPassword(req.body.newPassword);
  await user.save();
  await revokeAllUserSessions(String(user._id));
  await issueSession(res, user, req.headers['user-agent']);
  sendSuccess(res, { passwordChanged: true });
}
