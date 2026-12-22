import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { Response } from 'express';
import { OAuth2Client } from 'google-auth-library';
import { env } from '../config/env';
import { Club, IUser, Judge, RefreshToken, User, Volunteer } from '../models';
import { ACCESS_COOKIE_NAME, REFRESH_COOKIE_NAME } from '../middleware/auth';
import { issueCsrfCookie } from '../middleware/csrf';
import { generateRandomHex, sha256 } from '../utils/crypto';
import { BadRequestError, ConflictError, ForbiddenError, UnauthorizedError } from '../utils/errors';
import { recordAudit } from './audit.service';

const googleClient = new OAuth2Client();

const BCRYPT_ROUNDS = env.NODE_ENV === 'test' ? 6 : 12;

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

function signAccessToken(user: IUser): string {
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
      type: 'access',
    },
    env.JWT_ACCESS_SECRET,
    { expiresIn: env.JWT_ACCESS_EXPIRES_IN as jwt.SignOptions['expiresIn'] }
  );
}

function cookieBaseOptions() {
  return {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAME_SITE,
    path: '/',
  };
}

export async function issueSession(
  res: Response,
  user: IUser,
  userAgent = '',
  existingFamilyId?: string
): Promise<{ csrfToken: string }> {
  const accessToken = signAccessToken(user);
  const rawRefresh = generateRandomHex(40);
  const tokenHash = sha256(rawRefresh);
  const familyId = existingFamilyId || crypto.randomUUID();
  const expiresAt = new Date(Date.now() + env.JWT_REFRESH_EXPIRES_DAYS * 24 * 60 * 60 * 1000);

  await RefreshToken.create({
    userId: user._id,
    tokenHash,
    familyId,
    expiresAt,
    userAgent: userAgent.slice(0, 240),
  });

  res.cookie(ACCESS_COOKIE_NAME, accessToken, {
    ...cookieBaseOptions(),
    maxAge: 15 * 60 * 1000,
  });

  res.cookie(REFRESH_COOKIE_NAME, rawRefresh, {
    ...cookieBaseOptions(),
    maxAge: env.JWT_REFRESH_EXPIRES_DAYS * 24 * 60 * 60 * 1000,
  });

  const csrfToken = issueCsrfCookie(res);
  return { csrfToken };
}

export function clearSessionCookies(res: Response): void {
  const opts = cookieBaseOptions();
  res.clearCookie(ACCESS_COOKIE_NAME, opts);
  res.clearCookie(REFRESH_COOKIE_NAME, opts);
}

export async function registerStudent(
  input: {
    name: string;
    email: string;
    password: string;
    department?: string;
    rollNumber?: string;
    phone?: string;
  },
  meta: { ip?: string; userAgent?: string }
): Promise<IUser> {
  const email = input.email.toLowerCase().trim();
  const existing = await User.findOne({ email });
  if (existing) {
    throw new ConflictError('An account with this email already exists.', 'EMAIL_EXISTS');
  }

  const normalizedRoll = input.rollNumber?.trim().toUpperCase();
  if (normalizedRoll) {
    const existingRoll = await User.findOne({ rollNumber: normalizedRoll });
    if (existingRoll) {
      throw new ConflictError('An account with this roll number already exists.', 'ROLL_EXISTS');
    }
  }

  const passwordHash = await hashPassword(input.password);
  const user = await User.create({
    name: input.name.trim(),
    email,
    passwordHash,
    // Security invariant: public registration ALWAYS assigns 'student'
    role: 'student',
    department: input.department?.trim() || '',
    rollNumber: normalizedRoll || undefined,
    phone: input.phone?.trim() || '',
    status: 'active',
    lastLoginAt: new Date(),
  });

  await recordAudit({
    actorId: user._id,
    actorRole: user.role,
    action: 'auth.registered',
    entityType: 'User',
    entityId: user._id,
    ip: meta.ip,
    userAgent: meta.userAgent,
  });

  return user;
}

export async function authenticateUser(
  emailRaw: string,
  password: string,
  meta: { ip?: string; userAgent?: string }
): Promise<IUser> {
  const email = emailRaw.toLowerCase().trim();
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !user.passwordHash) {
    throw new UnauthorizedError('Invalid email or password. If you signed up with Google, use Google Sign-In.', 'INVALID_CREDENTIALS');
  }
  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) {
    throw new UnauthorizedError('Invalid email or password.', 'INVALID_CREDENTIALS');
  }
  if (user.status !== 'active') {
    throw new UnauthorizedError('Your account has been suspended or deactivated.', 'ACCOUNT_INACTIVE');
  }
  user.lastLoginAt = new Date();
  await user.save();

  await recordAudit({
    actorId: user._id,
    actorRole: user.role,
    action: 'auth.login',
    entityType: 'User',
    entityId: user._id,
    ip: meta.ip,
    userAgent: meta.userAgent,
  });

  return user;
}

export async function authenticateWithGoogle(
  idToken: string,
  portal: 'student' | 'club',
  meta: { ip?: string; userAgent?: string }
): Promise<IUser> {
  if (!env.GOOGLE_CLIENT_ID) {
    throw new BadRequestError(
      'Google Sign-In is not configured on this server yet. Please set GOOGLE_CLIENT_ID or sign in with email and password.',
      'GOOGLE_NOT_CONFIGURED'
    );
  }

  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken,
      audience: env.GOOGLE_CLIENT_ID,
    });
    payload = ticket.getPayload();
  } catch {
    throw new UnauthorizedError('Invalid or expired Google Sign-In token.', 'GOOGLE_TOKEN_INVALID');
  }

  if (!payload || !payload.email || !payload.sub) {
    throw new UnauthorizedError('Google account did not return a valid email identity.', 'GOOGLE_TOKEN_INVALID');
  }
  if (!payload.email_verified) {
    throw new UnauthorizedError('Your Google email address must be verified.', 'GOOGLE_EMAIL_UNVERIFIED');
  }

  const email = payload.email.toLowerCase().trim();

  if (portal === 'club') {
    // Strict security: Google login on the Club portal ONLY works for pre-approved official club emails
    const clubUser = await User.findOne({ email, role: { $in: ['club_admin', 'admin'] } });
    if (!clubUser) {
      throw new ForbiddenError(
        'This Google account is not an approved official club email. Contact the Campus Admin to register your club.',
        'CLUB_NOT_AUTHORIZED'
      );
    }
    if (clubUser.status !== 'active') {
      throw new ForbiddenError('This club account is currently suspended or pending approval.', 'ACCOUNT_INACTIVE');
    }
    if (clubUser.role === 'club_admin' && clubUser.clubId) {
      const club = await Club.findById(clubUser.clubId).select('status');
      if (!club || club.status !== 'active') {
        throw new ForbiddenError('Your club is currently suspended or pending approval.', 'CLUB_INACTIVE');
      }
    }
    if (!clubUser.googleSub) {
      clubUser.googleSub = payload.sub;
      clubUser.authProvider = clubUser.authProvider === 'local' ? 'both' : clubUser.authProvider;
    }
    clubUser.lastLoginAt = new Date();
    await clubUser.save();

    await recordAudit({
      actorId: clubUser._id,
      actorRole: clubUser.role,
      action: 'auth.google_club_login',
      entityType: 'User',
      entityId: clubUser._id,
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    return clubUser;
  }

  // Student portal
  let student = await User.findOne({ $or: [{ googleSub: payload.sub }, { email }] });
  if (student) {
    if (student.role === 'club_admin' || student.role === 'admin') {
      throw new ForbiddenError('Please sign in through the Club / Admin portal.', 'WRONG_PORTAL');
    }
    if (student.status !== 'active') {
      throw new UnauthorizedError('Your account has been suspended or deactivated.', 'ACCOUNT_INACTIVE');
    }
    if (!student.googleSub) {
      student.googleSub = payload.sub;
      student.authProvider = student.authProvider === 'local' ? 'both' : student.authProvider;
    }
    student.lastLoginAt = new Date();
    await student.save();
  } else {
    const allowedDomains = env.ALLOWED_STUDENT_EMAIL_DOMAINS.split(',')
      .map((d) => d.trim().toLowerCase())
      .filter(Boolean);
    const domain = email.split('@')[1] || '';
    if (allowedDomains.length > 0 && !allowedDomains.includes(domain)) {
      throw new ForbiddenError(
        `Please sign in with an allowed campus email (${allowedDomains.join(', ')}).`,
        'DOMAIN_NOT_ALLOWED'
      );
    }
    student = await User.create({
      name: (payload.name || email.split('@')[0]).slice(0, 100),
      email,
      role: 'student',
      authProvider: 'google',
      googleSub: payload.sub,
      status: 'active',
      lastLoginAt: new Date(),
    });
  }

  await recordAudit({
    actorId: student._id,
    actorRole: student.role,
    action: 'auth.google_student_login',
    entityType: 'User',
    entityId: student._id,
    ip: meta.ip,
    userAgent: meta.userAgent,
  });

  return student;
}

export async function rotateRefreshToken(
  res: Response,
  rawRefresh: string | undefined,
  userAgent = ''
): Promise<IUser> {
  if (!rawRefresh) {
    throw new UnauthorizedError('Refresh token missing.', 'REFRESH_MISSING');
  }
  const tokenHash = sha256(rawRefresh);
  const stored = await RefreshToken.findOne({ tokenHash });
  if (!stored) {
    throw new UnauthorizedError('Invalid refresh token.', 'REFRESH_INVALID');
  }
  // Reuse detection: revoke whole token family if a previously revoked token is replayed
  if (stored.revokedAt) {
    await RefreshToken.updateMany(
      { familyId: stored.familyId, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
    clearSessionCookies(res);
    throw new UnauthorizedError('Session invalidated due to token reuse.', 'REFRESH_REUSED');
  }
  if (stored.expiresAt.getTime() < Date.now()) {
    stored.revokedAt = new Date();
    await stored.save();
    clearSessionCookies(res);
    throw new UnauthorizedError('Refresh token expired. Please log in again.', 'REFRESH_EXPIRED');
  }

  const user = await User.findById(stored.userId);
  if (!user || user.status !== 'active') {
    await RefreshToken.updateMany({ userId: stored.userId, revokedAt: null }, { $set: { revokedAt: new Date() } });
    clearSessionCookies(res);
    throw new UnauthorizedError('Account unavailable.', 'ACCOUNT_INACTIVE');
  }

  // Rotate token
  stored.revokedAt = new Date();
  await stored.save();
  await issueSession(res, user, userAgent, stored.familyId);
  return user;
}

export async function revokeRefreshFamily(rawRefresh: string | undefined): Promise<void> {
  if (!rawRefresh) return;
  const tokenHash = sha256(rawRefresh);
  const stored = await RefreshToken.findOne({ tokenHash });
  if (stored) {
    await RefreshToken.updateMany(
      { familyId: stored.familyId, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
  }
}

export async function revokeAllUserSessions(userId: string): Promise<void> {
  await RefreshToken.updateMany({ userId, revokedAt: null }, { $set: { revokedAt: new Date() } });
}

export async function ensureRoleProfile(user: IUser): Promise<void> {
  if (user.role === 'volunteer') {
    await Volunteer.updateOne(
      { userId: user._id },
      { $setOnInsert: { userId: user._id, department: user.department || '', skills: [], isActive: true } },
      { upsert: true }
    );
  } else if (user.role === 'judge') {
    await Judge.updateOne(
      { userId: user._id },
      { $setOnInsert: { userId: user._id, affiliation: user.department || 'VIT-AP University', expertise: [], isActive: true } },
      { upsert: true }
    );
  }
}
