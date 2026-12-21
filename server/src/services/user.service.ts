import mongoose from 'mongoose';
import { AuditLog, Event, Judge, Registration, User, UserRole, UserStatus, Volunteer } from '../models';
import { BadRequestError, ConflictError, NotFoundError } from '../utils/errors';
import { buildPaginationMeta, parsePagination } from '../utils/pagination';
import { recordAudit } from './audit.service';
import { ensureRoleProfile, hashPassword, revokeAllUserSessions } from './auth.service';

export async function listUsers(query: {
  page?: unknown;
  limit?: unknown;
  search?: string;
  role?: string;
  status?: string;
}) {
  const pagination = parsePagination(query, 20, 100);
  const filter: Record<string, unknown> = {};
  if (query.role && ['admin', 'organizer', 'student', 'judge', 'volunteer'].includes(query.role)) {
    filter.role = query.role;
  }
  if (query.status && ['active', 'suspended', 'deactivated'].includes(query.status)) {
    filter.status = query.status;
  }
  if (query.search?.trim()) {
    const q = query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { name: { $regex: q, $options: 'i' } },
      { email: { $regex: q, $options: 'i' } },
      { rollNumber: { $regex: q, $options: 'i' } },
    ];
  }
  const [items, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(pagination.skip).limit(pagination.limit),
    User.countDocuments(filter),
  ]);
  return { items, meta: buildPaginationMeta(total, pagination) };
}

export async function adminCreateUser(
  input: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
    department?: string;
    rollNumber?: string;
    phone?: string;
    expertise?: string[];
    skills?: string[];
    affiliation?: string;
    designation?: string;
  },
  actor: { _id: string; role: string }
) {
  const email = input.email.toLowerCase().trim();
  const exists = await User.findOne({ email });
  if (exists) throw new ConflictError('An account with this email already exists.');

  const passwordHash = await hashPassword(input.password);
  const user = await User.create({
    name: input.name.trim(),
    email,
    passwordHash,
    role: input.role,
    department: input.department?.trim() || '',
    rollNumber: input.rollNumber?.trim().toUpperCase() || undefined,
    phone: input.phone?.trim() || '',
    status: 'active',
  });

  if (user.role === 'volunteer') {
    await Volunteer.create({
      userId: user._id,
      skills: input.skills || [],
      department: input.department || '',
      isActive: true,
    });
  } else if (user.role === 'judge') {
    await Judge.create({
      userId: user._id,
      expertise: input.expertise || [],
      affiliation: input.affiliation || 'VIT-AP University',
      designation: input.designation || '',
      isActive: true,
    });
  }

  await recordAudit({
    actorId: actor._id,
    actorRole: actor.role,
    action: 'admin.user_created',
    entityType: 'User',
    entityId: user._id,
    metadata: { email: user.email, role: user.role },
  });

  return user;
}

export async function getUserDetail(userId: string) {
  const user = await User.findById(userId);
  if (!user) throw new NotFoundError('User not found');
  const [organizedEventsCount, registrationsCount] = await Promise.all([
    Event.countDocuments({ organizerId: user._id }),
    Registration.countDocuments({ participantId: user._id }),
  ]);
  return { user, stats: { organizedEventsCount, registrationsCount } };
}

export async function updateUserStatus(
  userId: string,
  status: UserStatus,
  reason: string | undefined,
  actor: { _id: string; role: string }
) {
  if (String(actor._id) === userId && status !== 'active') {
    throw new BadRequestError('Administrators cannot suspend or deactivate their own account.');
  }
  const user = await User.findById(userId);
  if (!user) throw new NotFoundError('User not found');
  const previousStatus = user.status;
  user.status = status;
  await user.save();

  if (status !== 'active') {
    await revokeAllUserSessions(userId);
  }

  await recordAudit({
    actorId: actor._id,
    actorRole: actor.role,
    action: 'admin.user_status_changed',
    entityType: 'User',
    entityId: user._id,
    metadata: { previousStatus, newStatus: status, reason: reason || '' },
  });
  return user;
}

export async function updateUserRole(
  userId: string,
  role: UserRole,
  actor: { _id: string; role: string }
) {
  if (String(actor._id) === userId && role !== 'admin') {
    throw new BadRequestError('Administrators cannot demote their own account.');
  }
  const user = await User.findById(userId);
  if (!user) throw new NotFoundError('User not found');
  const previousRole = user.role;
  user.role = role;
  await user.save();
  await ensureRoleProfile(user);

  await recordAudit({
    actorId: actor._id,
    actorRole: actor.role,
    action: 'admin.user_role_changed',
    entityType: 'User',
    entityId: user._id,
    metadata: { previousRole, newRole: role },
  });
  return user;
}

export async function listAuditLogs(query: {
  page?: unknown;
  limit?: unknown;
  action?: string;
  eventId?: string;
  entityType?: string;
}) {
  const pagination = parsePagination(query, 30, 100);
  const filter: Record<string, unknown> = {};
  if (query.action?.trim()) {
    const q = query.action.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.action = { $regex: q, $options: 'i' };
  }
  if (query.entityType?.trim()) {
    filter.entityType = query.entityType.trim();
  }
  if (query.eventId && mongoose.isValidObjectId(query.eventId)) {
    filter.eventId = new mongoose.Types.ObjectId(query.eventId);
  }
  const [items, total] = await Promise.all([
    AuditLog.find(filter)
      .sort({ createdAt: -1 })
      .skip(pagination.skip)
      .limit(pagination.limit)
      .populate('actorId', 'name email role')
      .populate('eventId', 'title'),
    AuditLog.countDocuments(filter),
  ]);
  return { items, meta: buildPaginationMeta(total, pagination) };
}
