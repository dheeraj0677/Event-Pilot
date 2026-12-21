import mongoose from 'mongoose';
import { Event, IUser, Team, TeamMember } from '../models';
import { generateInviteCode } from '../utils/crypto';
import { BadRequestError, ConflictError, ForbiddenError, NotFoundError } from '../utils/errors';
import { withTransaction } from '../utils/transaction';

export async function createTeam(eventId: string, name: string, actor: IUser) {
  return withTransaction(async (session) => {
    const event = await Event.findById(eventId).session(session);
    if (!event) throw new NotFoundError('Event not found');
    if (event.participationType !== 'team') {
      throw new BadRequestError('Teams can only be created for team-based events.');
    }
    if (!['published', 'registration_open', 'full'].includes(event.status)) {
      throw new BadRequestError('Team creation is not currently open for this event.');
    }

    const existingMembership = await TeamMember.findOne({
      eventId: event._id,
      userId: actor._id,
      status: 'active',
    }).session(session);
    if (existingMembership) {
      throw new ConflictError('You are already part of an active team for this event.', 'ALREADY_IN_TEAM');
    }

    let inviteCode = generateInviteCode(8);
    while (await Team.exists({ inviteCode }).session(session)) {
      inviteCode = generateInviteCode(8);
    }

    const [team] = await Team.create(
      [
        {
          eventId: event._id,
          name: name.trim(),
          inviteCode,
          leaderId: actor._id,
          maxSize: event.maxTeamSize,
          isLocked: false,
          status: 'forming',
        },
      ],
      { session }
    );

    await TeamMember.create(
      [
        {
          eventId: event._id,
          teamId: team._id,
          userId: actor._id,
          memberRole: 'leader',
          status: 'active',
        },
      ],
      { session }
    );

    return getTeamDetails(String(team._id), actor, session);
  });
}

export async function joinTeamByInviteCode(inviteCodeRaw: string, actor: IUser) {
  const inviteCode = inviteCodeRaw.trim().toUpperCase();
  return withTransaction(async (session) => {
    const team = await Team.findOne({ inviteCode }).session(session);
    if (!team || team.status === 'disbanded') {
      throw new NotFoundError('Invalid or inactive team invite code.', 'INVALID_INVITE_CODE');
    }
    if (team.isLocked || team.status !== 'forming') {
      throw new ConflictError('This team has already finalized its registration and is locked.', 'TEAM_LOCKED');
    }

    const event = await Event.findById(team.eventId).session(session);
    if (!event || !['published', 'registration_open', 'full'].includes(event.status)) {
      throw new BadRequestError('This event is no longer accepting team changes.');
    }

    const existingMembership = await TeamMember.findOne({
      eventId: team.eventId,
      userId: actor._id,
      status: 'active',
    }).session(session);
    if (existingMembership) {
      throw new ConflictError('You already belong to an active team for this event.', 'ALREADY_IN_TEAM');
    }

    const memberCount = await TeamMember.countDocuments({
      teamId: team._id,
      status: 'active',
    }).session(session);
    if (memberCount >= team.maxSize) {
      throw new ConflictError(`Team "${team.name}" is already at maximum size (${team.maxSize}).`, 'TEAM_FULL');
    }

    await TeamMember.create(
      [
        {
          eventId: team.eventId,
          teamId: team._id,
          userId: actor._id,
          memberRole: 'member',
          status: 'active',
        },
      ],
      { session }
    );

    return getTeamDetails(String(team._id), actor, session);
  });
}

export async function getTeamDetails(teamId: string, actor: IUser, session?: mongoose.ClientSession) {
  const team = await Team.findById(teamId)
    .populate('eventId', 'title slug eventDate minTeamSize maxTeamSize status participationType capacityUnit organizerId')
    .populate('leaderId', 'name email rollNumber department')
    .session(session || null);
  if (!team) throw new NotFoundError('Team not found');

  const members = await TeamMember.find({ teamId: team._id, status: 'active' })
    .populate('userId', 'name email rollNumber department')
    .sort({ memberRole: 1, joinedAt: 1 })
    .session(session || null);

  const eventObj = team.eventId as unknown as { organizerId?: mongoose.Types.ObjectId };
  const isMember = members.some((m) => String((m.userId as unknown as { _id: mongoose.Types.ObjectId })._id) === String(actor._id));
  const isAuthorized =
    isMember ||
    actor.role === 'admin' ||
    (actor.role === 'organizer' && eventObj?.organizerId?.equals(actor._id));

  if (!isAuthorized) {
    throw new ForbiddenError('You do not have permission to view this team.');
  }

  return {
    team,
    members,
    memberCount: members.length,
  };
}

export async function listMyTeams(userId: mongoose.Types.ObjectId) {
  const memberships = await TeamMember.find({ userId, status: 'active' }).select('teamId');
  const teamIds = memberships.map((m) => m.teamId);
  if (!teamIds.length) return [];

  const teams = await Team.find({ _id: { $in: teamIds }, status: { $ne: 'disbanded' } })
    .sort({ createdAt: -1 })
    .populate('eventId', 'title slug eventDate status minTeamSize maxTeamSize participationType capacityUnit regClosesAt')
    .populate('leaderId', 'name email rollNumber');

  const allMembers = await TeamMember.find({ teamId: { $in: teamIds }, status: 'active' })
    .populate('userId', 'name email rollNumber department')
    .sort({ joinedAt: 1 });

  return teams.map((t) => ({
    ...t.toObject(),
    members: allMembers.filter((m) => m.teamId.equals(t._id)),
  }));
}

export async function removeTeamMember(teamId: string, targetUserId: string, actor: IUser) {
  return withTransaction(async (session) => {
    const team = await Team.findById(teamId).session(session);
    if (!team) throw new NotFoundError('Team not found');
    if (team.isLocked && actor.role !== 'admin') {
      throw new ConflictError('Cannot modify team members after team registration is submitted.');
    }

    const isLeader = team.leaderId.equals(actor._id);
    const isSelf = String(actor._id) === targetUserId;
    if (!isLeader && !isSelf && actor.role !== 'admin') {
      throw new ForbiddenError('Only the team leader or the member themselves can leave/remove.');
    }

    const membership = await TeamMember.findOne({
      teamId: team._id,
      userId: targetUserId,
      status: 'active',
    }).session(session);
    if (!membership) throw new NotFoundError('Team member not found.');

    if (membership.memberRole === 'leader') {
      const otherCount = await TeamMember.countDocuments({
        teamId: team._id,
        status: 'active',
        userId: { $ne: targetUserId },
      }).session(session);
      if (otherCount > 0) {
        throw new BadRequestError(
          'Team leader cannot leave while other members remain. Remove members first or keep leadership.'
        );
      }
      team.status = 'disbanded';
      await team.save({ session });
    }

    membership.status = isSelf ? 'left' : 'removed';
    await membership.save({ session });

    return { removed: true, teamDisbanded: team.status === 'disbanded' };
  });
}
