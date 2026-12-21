import { Request, Response } from 'express';
import { getCertificateForRegistration, verifyCertificateCode } from '../services/certificate.service';
import {
  cancelRegistration,
  getRegistrationDetail,
  listEventRegistrations,
  listMyRegistrations,
  registerForEvent,
} from '../services/registration.service';
import {
  createTeam,
  getTeamDetails,
  joinTeamByInviteCode,
  listMyTeams,
  removeTeamMember,
} from '../services/team.service';
import {
  acceptWaitlistOffer,
  declineWaitlistOffer,
  getEventWaitlist,
  organizerBypassWaitlistEntry,
  organizerOverridePromote,
} from '../services/waitlist.service';
import { sendSuccess } from '../utils/response';

export async function postTeam(req: Request, res: Response) {
  const data = await createTeam(req.params.eventId, req.body.name, req.user!);
  sendSuccess(res, data, 201);
}

export async function postJoinTeam(req: Request, res: Response) {
  const data = await joinTeamByInviteCode(req.body.inviteCode, req.user!);
  sendSuccess(res, data);
}

export async function getMyTeams(req: Request, res: Response) {
  const data = await listMyTeams(req.user!._id);
  sendSuccess(res, data);
}

export async function getTeam(req: Request, res: Response) {
  const data = await getTeamDetails(req.params.teamId, req.user!);
  sendSuccess(res, data);
}

export async function deleteMember(req: Request, res: Response) {
  const data = await removeTeamMember(req.params.teamId, req.params.userId, req.user!);
  sendSuccess(res, data);
}

export async function postRegister(req: Request, res: Response) {
  const data = await registerForEvent(req.params.eventId, req.body, req.user!);
  sendSuccess(res, data, 201);
}

export async function getMyRegs(req: Request, res: Response) {
  const data = await listMyRegistrations(req.user!._id);
  sendSuccess(res, data);
}

export async function getReg(req: Request, res: Response) {
  const data = await getRegistrationDetail(req.params.id, req.user!);
  sendSuccess(res, data);
}

export async function postCancelReg(req: Request, res: Response) {
  const data = await cancelRegistration(req.params.id, req.body.reason, req.user!);
  sendSuccess(res, data);
}

export async function getEventRegs(req: Request, res: Response) {
  const result = await listEventRegistrations(req.params.eventId, req.query as Record<string, string>);
  sendSuccess(res, result.items, 200, result.meta);
}

export async function getWaitlist(req: Request, res: Response) {
  const data = await getEventWaitlist(req.params.eventId);
  sendSuccess(res, data);
}

export async function postAcceptOffer(req: Request, res: Response) {
  const data = await acceptWaitlistOffer(req.params.entryId, req.user!);
  sendSuccess(res, data);
}

export async function postDeclineOffer(req: Request, res: Response) {
  const data = await declineWaitlistOffer(req.params.entryId, req.user!);
  sendSuccess(res, data);
}

export async function postOverridePromote(req: Request, res: Response) {
  const data = await organizerOverridePromote(req.params.entryId, req.body.reason, req.user!);
  sendSuccess(res, data);
}

export async function postOverrideBypass(req: Request, res: Response) {
  const data = await organizerBypassWaitlistEntry(req.params.entryId, req.body.reason, req.user!);
  sendSuccess(res, data);
}

export async function getCertificate(req: Request, res: Response) {
  const data = await getCertificateForRegistration(req.params.id, req.user!);
  sendSuccess(res, data);
}

export async function verifyCertificate(req: Request, res: Response) {
  const data = await verifyCertificateCode(req.params.code);
  sendSuccess(res, data);
}
