import mongoose from 'mongoose';
import {
  AttendanceRecord,
  AuditLog,
  Category,
  Evaluation,
  Event,
  Registration,
  User,
  VolunteerAssignment,
  WaitlistEntry,
} from '../models';
import { buildCsv } from '../utils/csv';
import { ForbiddenError, NotFoundError } from '../utils/errors';
import { computeLeaderboard } from './evaluation.service';

export async function getAdminAnalytics() {
  const now = new Date();
  const [
    totalUsers,
    usersByRole,
    totalEvents,
    eventsByStatus,
    upcomingEvents,
    completedEvents,
    regStats,
    totalAttendance,
    totalEvaluations,
    totalVolunteersAssigned,
    hasDemoData,
    registrationTrends,
    eventParticipation,
    recentActivity,
  ] = await Promise.all([
    User.countDocuments({ status: 'active' }),
    User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
    Event.countDocuments({}),
    Event.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Event.countDocuments({ eventDate: { $gte: now }, status: { $in: ['published', 'registration_open', 'full'] } }),
    Event.countDocuments({ status: 'completed' }),
    Registration.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    AttendanceRecord.countDocuments({ status: { $in: ['present', 'corrected'] } }),
    Evaluation.countDocuments({ status: 'submitted' }),
    VolunteerAssignment.countDocuments({ taskStatus: { $ne: 'cancelled' } }),
    Event.exists({ isDemoData: true }),
    Registration.aggregate([
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 30 },
    ]),
    Event.find({ status: { $ne: 'draft' } })
      .sort({ confirmedSeats: -1 })
      .limit(8)
      .select('title maxCapacity confirmedSeats heldSeats capacityUnit status eventDate isDemoData'),
    AuditLog.find({})
      .sort({ createdAt: -1 })
      .limit(10)
      .populate('actorId', 'name role'),
  ]);

  const regMap = new Map<string, number>(regStats.map((r: { _id: string; count: number }) => [r._id, r.count]));
  const totalRegistrations = Array.from(regMap.values()).reduce((a, b) => a + b, 0);
  const confirmedTotal = (regMap.get('confirmed') || 0) + (regMap.get('attended') || 0) + (regMap.get('absent') || 0);
  const waitlistedTotal = regMap.get('waitlisted') || 0;
  const attendanceRate = confirmedTotal > 0 ? Math.round((totalAttendance / confirmedTotal) * 1000) / 10 : 0;

  const totalCapacity = eventParticipation.reduce((s, e) => s + e.maxCapacity, 0);
  const totalReserved = eventParticipation.reduce((s, e) => s + e.confirmedSeats + e.heldSeats, 0);
  const capacityUtilization = totalCapacity > 0 ? Math.round((totalReserved / totalCapacity) * 1000) / 10 : 0;

  const categories = await Category.find({ isActive: true }).select('name');
  const categoryBreakdown = await Event.aggregate([
    { $group: { _id: '$categoryId', count: { $sum: 1 } } },
  ]);
  const catNames = await Category.find({}).select('name');
  const catNameMap = new Map(catNames.map((c) => [String(c._id), c.name]));

  return {
    containsDemoData: Boolean(hasDemoData),
    kpis: {
      totalUsers,
      totalEvents,
      upcomingEvents,
      completedEvents,
      totalRegistrations,
      confirmedParticipants: confirmedTotal,
      waitlistedParticipants: waitlistedTotal,
      attendedParticipants: totalAttendance,
      attendanceRate,
      capacityUtilization,
      totalEvaluations,
      totalVolunteersAssigned,
      totalCategories: categories.length,
    },
    usersByRole: usersByRole.map((x: { _id: string; count: number }) => ({ role: x._id, count: x.count })),
    eventsByStatus: eventsByStatus.map((x: { _id: string; count: number }) => ({ status: x._id, count: x.count })),
    categoryBreakdown: categoryBreakdown.map((x: { _id: mongoose.Types.ObjectId; count: number }) => ({
      category: catNameMap.get(String(x._id)) || 'Other',
      count: x.count,
    })),
    registrationTrends: registrationTrends.map((x: { _id: string; count: number }) => ({
      date: x._id,
      count: x.count,
    })),
    topEvents: eventParticipation.map((e) => ({
      _id: e._id,
      title: e.title,
      status: e.status,
      confirmedSeats: e.confirmedSeats,
      maxCapacity: e.maxCapacity,
      capacityUnit: e.capacityUnit,
      utilization: e.maxCapacity > 0 ? Math.round(((e.confirmedSeats + e.heldSeats) / e.maxCapacity) * 100) : 0,
      isDemoData: e.isDemoData,
    })),
    recentActivity,
  };
}

export async function getOrganizerAnalytics(organizerId: mongoose.Types.ObjectId) {
  const events = await Event.find({ organizerId }).sort({ eventDate: -1 });
  const eventIds = events.map((e) => e._id);
  const now = new Date();

  const [regStats, attendanceCount, volunteerCount, evalCount, trends] = await Promise.all([
    Registration.aggregate([
      { $match: { eventId: { $in: eventIds } } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    AttendanceRecord.countDocuments({ eventId: { $in: eventIds }, status: { $in: ['present', 'corrected'] } }),
    VolunteerAssignment.countDocuments({ eventId: { $in: eventIds }, taskStatus: { $ne: 'cancelled' } }),
    Evaluation.countDocuments({ eventId: { $in: eventIds }, status: 'submitted' }),
    Registration.aggregate([
      { $match: { eventId: { $in: eventIds } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 30 },
    ]),
  ]);

  const regMap = new Map<string, number>(regStats.map((r: { _id: string; count: number }) => [r._id, r.count]));
  const totalRegistrations = Array.from(regMap.values()).reduce((a, b) => a + b, 0);
  const confirmedTotal = (regMap.get('confirmed') || 0) + (regMap.get('attended') || 0) + (regMap.get('absent') || 0);
  const waitlistedTotal = regMap.get('waitlisted') || 0;
  const totalCap = events.reduce((s, e) => s + e.maxCapacity, 0);
  const totalRes = events.reduce((s, e) => s + e.confirmedSeats + e.heldSeats, 0);

  return {
    containsDemoData: events.some((e) => e.isDemoData),
    kpis: {
      totalEvents: events.length,
      upcomingEvents: events.filter((e) => e.eventDate >= now && ['published', 'registration_open', 'full'].includes(e.status)).length,
      completedEvents: events.filter((e) => e.status === 'completed').length,
      totalRegistrations,
      confirmedParticipants: confirmedTotal,
      waitlistedParticipants: waitlistedTotal,
      attendedParticipants: attendanceCount,
      attendanceRate: confirmedTotal > 0 ? Math.round((attendanceCount / confirmedTotal) * 1000) / 10 : 0,
      capacityUtilization: totalCap > 0 ? Math.round((totalRes / totalCap) * 1000) / 10 : 0,
      volunteersAssigned: volunteerCount,
      evaluationsSubmitted: evalCount,
    },
    registrationTrends: trends.map((t: { _id: string; count: number }) => ({ date: t._id, count: t.count })),
    eventWise: events.map((e) => ({
      _id: e._id,
      title: e.title,
      status: e.status,
      confirmedSeats: e.confirmedSeats,
      heldSeats: e.heldSeats,
      maxCapacity: e.maxCapacity,
      utilization: e.maxCapacity > 0 ? Math.round(((e.confirmedSeats + e.heldSeats) / e.maxCapacity) * 100) : 0,
      isDemoData: e.isDemoData,
    })),
  };
}

export async function getEventAnalytics(eventId: string, actor: { _id: mongoose.Types.ObjectId; role: string; clubId?: mongoose.Types.ObjectId | null }) {
  const event = await Event.findById(eventId);
  if (!event) throw new NotFoundError('Event not found');
  const isClubOwner = actor.role === 'club_admin' && event.clubId && actor.clubId && event.clubId.equals(actor.clubId);
  if (actor.role !== 'admin' && !isClubOwner && !event.organizerId.equals(actor._id)) {
    throw new ForbiddenError('You can only view analytics for your own club events.');
  }

  const [regByStatus, waitlistStats, attendanceCount, volunteers, evalStats, trends] = await Promise.all([
    Registration.aggregate([
      { $match: { eventId: event._id } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    WaitlistEntry.aggregate([
      { $match: { eventId: event._id } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    AttendanceRecord.countDocuments({ eventId: event._id, status: { $in: ['present', 'corrected'] } }),
    VolunteerAssignment.aggregate([
      { $match: { eventId: event._id } },
      { $group: { _id: '$taskStatus', count: { $sum: 1 } } },
    ]),
    Evaluation.aggregate([
      { $match: { eventId: event._id, status: 'submitted' } },
      {
        $group: {
          _id: null,
          count: { $sum: 1 },
          avgScore: { $avg: '$totalScore' },
          maxScore: { $max: '$totalScore' },
          minScore: { $min: '$totalScore' },
        },
      },
    ]),
    Registration.aggregate([
      { $match: { eventId: event._id } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ]);

  const regMap = new Map<string, number>(regByStatus.map((x: { _id: string; count: number }) => [x._id, x.count]));
  const totalRegs = Array.from(regMap.values()).reduce((a, b) => a + b, 0);
  const eligible = (regMap.get('confirmed') || 0) + (regMap.get('attended') || 0) + (regMap.get('absent') || 0);
  const evalSummary = evalStats[0] || { count: 0, avgScore: 0, maxScore: 0, minScore: 0 };

  return {
    isDemoData: event.isDemoData,
    event: {
      _id: event._id,
      title: event.title,
      status: event.status,
      maxCapacity: event.maxCapacity,
      capacityUnit: event.capacityUnit,
      confirmedSeats: event.confirmedSeats,
      heldSeats: event.heldSeats,
    },
    kpis: {
      totalRegistrations: totalRegs,
      confirmed: eligible,
      waitlisted: regMap.get('waitlisted') || 0,
      cancelled: regMap.get('cancelled') || 0,
      attended: attendanceCount,
      attendanceRate: eligible > 0 ? Math.round((attendanceCount / eligible) * 1000) / 10 : 0,
      capacityUtilization:
        event.maxCapacity > 0
          ? Math.round(((event.confirmedSeats + event.heldSeats) / event.maxCapacity) * 1000) / 10
          : 0,
    },
    registrationsByStatus: regByStatus.map((x: { _id: string; count: number }) => ({ status: x._id, count: x.count })),
    waitlistByStatus: waitlistStats.map((x: { _id: string; count: number }) => ({ status: x._id, count: x.count })),
    volunteerByStatus: volunteers.map((x: { _id: string; count: number }) => ({ status: x._id, count: x.count })),
    evaluationSummary: {
      submittedCount: evalSummary.count,
      avgScore: Math.round((evalSummary.avgScore || 0) * 100) / 100,
      maxScore: evalSummary.maxScore || 0,
      minScore: evalSummary.minScore || 0,
    },
    registrationTrends: trends.map((t: { _id: string; count: number }) => ({ date: t._id, count: t.count })),
  };
}

export async function exportRegistrationsCsv(eventId: string): Promise<{ filename: string; csv: string }> {
  const event = await Event.findById(eventId);
  if (!event) throw new NotFoundError('Event not found');
  const regs = await Registration.find({ eventId })
    .sort({ createdAt: 1 })
    .populate('participantId', 'name email rollNumber department phone')
    .populate('teamId', 'name');

  const headers = [
    'Registration Code',
    'Status',
    'Type',
    'Team Name',
    'Participant Name',
    'Roll Number',
    'Email',
    'Department',
    'Seat Units',
    'Registered At',
  ];
  const rows = regs.map((r) => {
    const p = r.participantId as unknown as {
      name?: string;
      email?: string;
      rollNumber?: string;
      department?: string;
    };
    const t = r.teamId as unknown as { name?: string } | null;
    return [
      r.registrationCode,
      r.status,
      r.participationType,
      t?.name || '',
      p?.name || '',
      p?.rollNumber || '',
      p?.email || '',
      p?.department || '',
      r.seatCount,
      r.createdAt.toISOString(),
    ];
  });
  return { filename: `${event.slug}-registrations.csv`, csv: buildCsv(headers, rows) };
}

export async function exportAttendanceCsv(eventId: string): Promise<{ filename: string; csv: string }> {
  const event = await Event.findById(eventId);
  if (!event) throw new NotFoundError('Event not found');
  const records = await AttendanceRecord.find({ eventId })
    .sort({ checkedInAt: 1 })
    .populate({
      path: 'registrationId',
      select: 'registrationCode participationType participantId teamId',
      populate: [
        { path: 'participantId', select: 'name email rollNumber department' },
        { path: 'teamId', select: 'name' },
      ],
    })
    .populate('checkedInBy', 'name email');

  const headers = [
    'Registration Code',
    'Participant Name',
    'Roll Number',
    'Email',
    'Team Name',
    'Status',
    'Method',
    'Checked In At',
    'Verified By',
  ];
  const rows = records.map((rec) => {
    const r = rec.registrationId as unknown as {
      registrationCode?: string;
      participantId?: { name?: string; rollNumber?: string; email?: string };
      teamId?: { name?: string } | null;
    };
    const vol = rec.checkedInBy as unknown as { name?: string };
    return [
      r?.registrationCode || '',
      r?.participantId?.name || '',
      r?.participantId?.rollNumber || '',
      r?.participantId?.email || '',
      r?.teamId?.name || '',
      rec.status,
      rec.method,
      rec.checkedInAt.toISOString(),
      vol?.name || '',
    ];
  });
  return { filename: `${event.slug}-attendance.csv`, csv: buildCsv(headers, rows) };
}

export async function exportResultsCsv(eventId: string): Promise<{ filename: string; csv: string }> {
  const board = await computeLeaderboard(eventId);
  const headers = [
    'Rank',
    'Tied',
    'Registration Code',
    'Participant / Team',
    'Roll Number',
    'Judges Count',
    ...board.criteria.map((c) => `${c.name} (/${c.maxMarks})`),
    `Average Total (/${board.maxPossibleScore})`,
    'Tie Note',
  ];
  const rows = board.entries.map((e) => [
    e.rank,
    e.isTied ? 'YES' : 'NO',
    e.registrationCode,
    e.displayName,
    e.rollNumber || '',
    e.judgesCount,
    ...board.criteria.map((c) => e.criterionAverages.find((a) => a.criterionId === String(c._id))?.avgScore ?? ''),
    e.averageTotal,
    e.tieBreakerNote,
  ]);
  return { filename: `${board.event.slug}-results.csv`, csv: buildCsv(headers, rows) };
}
