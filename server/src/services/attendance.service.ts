import mongoose from 'mongoose';
import {
  AttendanceRecord,
  Event,
  IUser,
  QRPass,
  Registration,
  TeamMember,
  VolunteerAssignment,
} from '../models';
import { sha256 } from '../utils/crypto';
import { BadRequestError, ConflictError, ForbiddenError, NotFoundError } from '../utils/errors';
import { withTransaction } from '../utils/transaction';
import { recordAudit } from './audit.service';
import { createNotification } from './notification.service';

async function assertScannerAuthorization(eventId: string, actor: IUser) {
  const event = await Event.findById(eventId);
  if (!event) throw new NotFoundError('Event not found');
  if (actor.role === 'admin') return event;
  if (actor.role === 'club_admin' && event.clubId && actor.clubId && event.clubId.equals(actor.clubId)) return event;
  if ((actor.role === 'organizer' || actor.role === 'club_admin') && event.organizerId.equals(actor._id)) return event;
  if (actor.role === 'volunteer') {
    const assignment = await VolunteerAssignment.findOne({
      eventId: event._id,
      userId: actor._id,
      taskStatus: { $in: ['assigned', 'in_progress'] },
    });
    if (!assignment) {
      throw new ForbiddenError('You are not assigned to this event.');
    }
    if (!assignment.canScanQR) {
      throw new ForbiddenError('QR scanner access is disabled for your assignment.');
    }
    return event;
  }
  throw new ForbiddenError('You do not have permission to check in participants.');
}

async function buildParticipantDisplay(regId: mongoose.Types.ObjectId) {
  const reg = await Registration.findById(regId)
    .populate('participantId', 'name email rollNumber department')
    .populate('teamId', 'name inviteCode');
  if (!reg) return null;
  let teamMembers: Array<{ name: string; rollNumber?: string; memberRole: string }> = [];
  if (reg.teamId) {
    const members = await TeamMember.find({
      teamId: (reg.teamId as unknown as { _id: mongoose.Types.ObjectId })._id,
      status: 'active',
    }).populate('userId', 'name rollNumber');
    teamMembers = members.map((m) => {
      const u = m.userId as unknown as { name: string; rollNumber?: string };
      return { name: u?.name || 'Member', rollNumber: u?.rollNumber, memberRole: m.memberRole };
    });
  }
  return {
    registrationId: reg._id,
    registrationCode: reg.registrationCode,
    participationType: reg.participationType,
    seatCount: reg.seatCount,
    status: reg.status,
    participant: reg.participantId,
    team: reg.teamId,
    teamMembers,
  };
}

export async function scanQRCodeCheckIn(eventId: string, rawToken: string, actor: IUser) {
  const event = await assertScannerAuthorization(eventId, actor);
  if (event.status === 'cancelled') {
    throw new BadRequestError('Cannot check in participants for a cancelled event.', 'EVENT_CANCELLED');
  }

  const trimmed = rawToken.trim();
  if (!trimmed || trimmed.length < 16) {
    throw new BadRequestError('Invalid QR pass token format.', 'INVALID_TOKEN');
  }

  const tokenHash = sha256(trimmed);
  const qrPass = await QRPass.findOne({ tokenHash });
  if (!qrPass) {
    throw new NotFoundError('QR pass not recognized. Please verify the pass.', 'INVALID_TOKEN');
  }

  if (String(qrPass.eventId) !== String(event._id)) {
    throw new BadRequestError(
      'This QR pass belongs to a different event and cannot be checked in here.',
      'WRONG_EVENT'
    );
  }

  if (!qrPass.isActive) {
    throw new BadRequestError(
      `This QR pass has been revoked (${qrPass.revokeReason || 'no longer active'}).`,
      'REVOKED_TOKEN'
    );
  }

  // Check if already checked in before transaction for rich conflict message
  const existingRecord = await AttendanceRecord.findOne({ registrationId: qrPass.registrationId }).populate(
    'checkedInBy',
    'name role'
  );
  if (existingRecord && existingRecord.status !== 'revoked') {
    const info = await buildParticipantDisplay(qrPass.registrationId);
    throw new ConflictError('This participant has already been checked in.', 'ALREADY_CHECKED_IN', {
      checkedInAt: existingRecord.checkedInAt,
      checkedInBy: existingRecord.checkedInBy,
      method: existingRecord.method,
      participantInfo: info,
    });
  }

  return withTransaction(async (session) => {
    const reg = await Registration.findById(qrPass.registrationId).session(session);
    if (!reg) throw new NotFoundError('Registration not found');
    if (reg.status === 'cancelled') {
      throw new BadRequestError('This registration was cancelled.', 'REGISTRATION_CANCELLED');
    }
    if (reg.status === 'waitlisted') {
      throw new BadRequestError('Waitlisted registrations cannot be checked in.', 'NOT_CONFIRMED');
    }

    const dupInside = await AttendanceRecord.findOne({ registrationId: reg._id }).session(session);
    if (dupInside && dupInside.status !== 'revoked') {
      throw new ConflictError('This participant has already been checked in.', 'ALREADY_CHECKED_IN', {
        checkedInAt: dupInside.checkedInAt,
        method: dupInside.method,
      });
    }

    let record;
    if (dupInside && dupInside.status === 'revoked') {
      dupInside.status = 'present';
      dupInside.checkedInAt = new Date();
      dupInside.checkedInBy = actor._id;
      dupInside.method = 'qr_scan';
      dupInside.corrections.push({
        actorId: actor._id,
        reason: 'Re-checked in via QR pass scan',
        previousStatus: 'revoked',
        newStatus: 'present',
        at: new Date(),
      });
      await dupInside.save({ session });
      record = dupInside;
    } else {
      const [created] = await AttendanceRecord.create(
        [
          {
            eventId: event._id,
            registrationId: reg._id,
            qrPassId: qrPass._id,
            checkedInBy: actor._id,
            method: 'qr_scan',
            checkedInAt: new Date(),
            status: 'present',
          },
        ],
        { session }
      );
      record = created;
    }

    reg.status = 'attended';
    await reg.save({ session });

    await createNotification(
      {
        userId: reg.participantId,
        eventId: event._id,
        type: 'attendance_marked',
        title: `Checked In: ${event.title}`,
        message: `Your attendance for "${event.title}" (${reg.registrationCode}) has been verified.`,
        actionUrl: '/student/registrations',
      },
      session
    );

    await recordAudit(
      {
        actorId: actor._id,
        actorRole: actor.role,
        action: 'attendance.qr_checked_in',
        entityType: 'AttendanceRecord',
        entityId: record._id,
        eventId: event._id,
        metadata: { registrationCode: reg.registrationCode, method: 'qr_scan' },
      },
      session
    );

    const participantInfo = await buildParticipantDisplay(reg._id);
    return {
      status: 'CHECKED_IN',
      record,
      participantInfo,
    };
  });
}

export async function searchEventParticipantsForCheckIn(eventId: string, query: string, actor: IUser) {
  await assertScannerAuthorization(eventId, actor);
  const q = (query || '').trim().toLowerCase();

  const regs = await Registration.find({
    eventId,
    status: { $in: ['confirmed', 'attended', 'absent'] },
  })
    .populate('participantId', 'name email rollNumber department')
    .populate('teamId', 'name inviteCode')
    .sort({ createdAt: -1 });

  const regIds = regs.map((r) => r._id);
  const records = await AttendanceRecord.find({ registrationId: { $in: regIds } });
  const recMap = new Map(records.map((rec) => [String(rec.registrationId), rec]));

  const filtered = regs.filter((r) => {
    if (!q) return true;
    const p = r.participantId as unknown as { name?: string; email?: string; rollNumber?: string };
    const t = r.teamId as unknown as { name?: string } | null;
    return (
      r.registrationCode.toLowerCase().includes(q) ||
      (p?.name || '').toLowerCase().includes(q) ||
      (p?.email || '').toLowerCase().includes(q) ||
      (p?.rollNumber || '').toLowerCase().includes(q) ||
      (t?.name || '').toLowerCase().includes(q)
    );
  });

  return filtered.slice(0, 40).map((r) => ({
    registrationId: r._id,
    registrationCode: r.registrationCode,
    status: r.status,
    participationType: r.participationType,
    seatCount: r.seatCount,
    participant: r.participantId,
    team: r.teamId,
    attendance: recMap.get(String(r._id)) || null,
  }));
}

export async function manualCheckIn(
  eventId: string,
  registrationId: string,
  note: string | undefined,
  actor: IUser
) {
  const event = await assertScannerAuthorization(eventId, actor);
  return withTransaction(async (session) => {
    const reg = await Registration.findOne({ _id: registrationId, eventId: event._id }).session(session);
    if (!reg) throw new NotFoundError('Registration not found for this event.');
    if (!['confirmed', 'absent'].includes(reg.status)) {
      if (reg.status === 'attended') {
        throw new ConflictError('This participant is already checked in.', 'ALREADY_CHECKED_IN');
      }
      throw new BadRequestError(`Cannot check in registration in status "${reg.status}".`);
    }

    const existing = await AttendanceRecord.findOne({ registrationId: reg._id }).session(session);
    if (existing && existing.status !== 'revoked') {
      throw new ConflictError('Attendance record already exists for this registration.', 'ALREADY_CHECKED_IN');
    }

    const [record] = await AttendanceRecord.create(
      [
        {
          eventId: event._id,
          registrationId: reg._id,
          checkedInBy: actor._id,
          method: 'manual_search',
          checkedInAt: new Date(),
          status: 'present',
          note: note?.trim() || 'Manual check-in fallback',
        },
      ],
      { session }
    );

    reg.status = 'attended';
    await reg.save({ session });

    await createNotification(
      {
        userId: reg.participantId,
        eventId: event._id,
        type: 'attendance_marked',
        title: `Checked In: ${event.title}`,
        message: `Your attendance for "${event.title}" was marked via manual verification.`,
        actionUrl: '/student/registrations',
      },
      session
    );

    await recordAudit(
      {
        actorId: actor._id,
        actorRole: actor.role,
        action: 'attendance.manual_checked_in',
        entityType: 'AttendanceRecord',
        entityId: record._id,
        eventId: event._id,
        metadata: { registrationCode: reg.registrationCode, note: note || '' },
      },
      session
    );

    const participantInfo = await buildParticipantDisplay(reg._id);
    return { status: 'CHECKED_IN', record, participantInfo };
  });
}

export async function getEventAttendance(eventId: string) {
  const [records, confirmedCount, attendedCount, absentCount] = await Promise.all([
    AttendanceRecord.find({ eventId })
      .sort({ checkedInAt: -1 })
      .populate({
        path: 'registrationId',
        select: 'registrationCode participationType seatCount status participantId teamId',
        populate: [
          { path: 'participantId', select: 'name email rollNumber department' },
          { path: 'teamId', select: 'name' },
        ],
      })
      .populate('checkedInBy', 'name email role'),
    Registration.countDocuments({ eventId, status: { $in: ['confirmed', 'attended', 'absent'] } }),
    Registration.countDocuments({ eventId, status: 'attended' }),
    Registration.countDocuments({ eventId, status: 'absent' }),
  ]);

  const attendanceRate = confirmedCount > 0 ? Math.round((attendedCount / confirmedCount) * 1000) / 10 : 0;

  return {
    records,
    summary: {
      totalEligible: confirmedCount,
      attended: attendedCount,
      absent: absentCount,
      pendingCheckIn: Math.max(0, confirmedCount - attendedCount - absentCount),
      attendanceRate,
    },
  };
}

export async function correctAttendanceRecord(
  recordId: string,
  newStatus: 'present' | 'revoked' | 'corrected',
  reason: string,
  actor: IUser
) {
  return withTransaction(async (session) => {
    const record = await AttendanceRecord.findById(recordId).session(session);
    if (!record) throw new NotFoundError('Attendance record not found.');

    const event = await Event.findById(record.eventId).session(session);
    if (!event) throw new NotFoundError('Event not found.');

    if (actor.role !== 'admin' && !(actor.role === 'organizer' && event.organizerId.equals(actor._id))) {
      throw new ForbiddenError('Only administrators or the event organizer can correct attendance records.');
    }

    const previousStatus = record.status;
    record.status = newStatus;
    record.corrections.push({
      actorId: actor._id,
      reason: reason.trim(),
      previousStatus,
      newStatus,
      at: new Date(),
    });
    await record.save({ session });

    await Registration.updateOne(
      { _id: record.registrationId },
      { $set: { status: newStatus === 'revoked' ? 'confirmed' : 'attended' } },
      { session }
    );

    await recordAudit(
      {
        actorId: actor._id,
        actorRole: actor.role,
        action: 'attendance.corrected',
        entityType: 'AttendanceRecord',
        entityId: record._id,
        eventId: event._id,
        metadata: { previousStatus, newStatus, reason: reason.trim() },
      },
      session
    );

    return record;
  });
}
