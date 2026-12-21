import QRCode from 'qrcode';
import mongoose, { ClientSession } from 'mongoose';
import { IRegistration, QRPass } from '../models';
import { decryptSecret, encryptSecret, generateOpaqueToken, sha256 } from '../utils/crypto';
import { ForbiddenError, NotFoundError } from '../utils/errors';

export async function issueQRPassForRegistration(
  registration: IRegistration,
  session?: ClientSession,
  isDemoData = false
) {
  const existing = await QRPass.findOne({ registrationId: registration._id }).session(session || null);
  if (existing && existing.isActive) {
    return existing;
  }

  const rawToken = generateOpaqueToken('ep1');
  const tokenHash = sha256(rawToken);
  const tokenCiphertext = encryptSecret(rawToken);

  if (existing) {
    existing.tokenHash = tokenHash;
    existing.tokenCiphertext = tokenCiphertext;
    existing.isActive = true;
    existing.revokedAt = null;
    existing.revokeReason = '';
    existing.issuedAt = new Date();
    await existing.save({ session });
    return existing;
  }

  const [created] = await QRPass.create(
    [
      {
        eventId: registration.eventId,
        registrationId: registration._id,
        participantId: registration.participantId,
        tokenHash,
        tokenCiphertext,
        issuedAt: new Date(),
        isActive: true,
        isDemoData,
      },
    ],
    { session }
  );
  return created;
}

export async function revokeQRPassForRegistration(
  registrationId: mongoose.Types.ObjectId | string,
  reason: string,
  session?: ClientSession
): Promise<void> {
  await QRPass.updateOne(
    { registrationId, isActive: true },
    { $set: { isActive: false, revokedAt: new Date(), revokeReason: reason } },
    { session }
  );
}

export async function renderQRPassDataUrl(rawToken: string): Promise<string> {
  return QRCode.toDataURL(rawToken, {
    errorCorrectionLevel: 'M',
    margin: 2,
    width: 320,
    color: {
      dark: '#0B1F3A',
      light: '#FFFFFF',
    },
  });
}

export async function getQRPassForParticipant(registrationId: string, requester: { _id: mongoose.Types.ObjectId; role: string }) {
  const pass = await QRPass.findOne({ registrationId })
    .select('+tokenCiphertext')
    .populate({
      path: 'registrationId',
      populate: [
        { path: 'participantId', select: 'name email rollNumber department' },
        { path: 'teamId', select: 'name inviteCode' },
      ],
    })
    .populate('eventId', 'title slug venue eventDate startTime endTime status organizerId');

  if (!pass) {
    throw new NotFoundError('No QR pass has been issued for this registration yet.');
  }

  const eventObj = pass.eventId as unknown as { organizerId?: mongoose.Types.ObjectId };
  const isOwner = pass.participantId.equals(requester._id);
  const isAdmin = requester.role === 'admin';
  const isOrganizer = requester.role === 'organizer' && eventObj?.organizerId?.equals(requester._id);

  if (!isOwner && !isAdmin && !isOrganizer) {
    throw new ForbiddenError('You can only view your own QR pass.');
  }

  const rawToken = pass.isActive ? decryptSecret(pass.tokenCiphertext) : null;
  const qrImageDataUrl = rawToken ? await renderQRPassDataUrl(rawToken) : null;

  return {
    _id: pass._id,
    isActive: pass.isActive,
    issuedAt: pass.issuedAt,
    revokedAt: pass.revokedAt,
    revokeReason: pass.revokeReason,
    qrToken: rawToken, // Opaque token only — zero PII
    qrImageDataUrl,
    event: pass.eventId,
    registration: pass.registrationId,
    isDemoData: pass.isDemoData,
  };
}

export async function listMyQRPasses(userId: mongoose.Types.ObjectId) {
  const passes = await QRPass.find({ participantId: userId })
    .select('+tokenCiphertext')
    .sort({ issuedAt: -1 })
    .populate('eventId', 'title slug venue eventDate startTime endTime status posterFileId posterUrl')
    .populate({
      path: 'registrationId',
      select: 'registrationCode status participationType seatCount teamId',
      populate: { path: 'teamId', select: 'name' },
    });

  const results = await Promise.all(
    passes.map(async (pass) => {
      const rawToken = pass.isActive ? decryptSecret(pass.tokenCiphertext) : null;
      const qrImageDataUrl = rawToken ? await renderQRPassDataUrl(rawToken) : null;
      return {
        _id: pass._id,
        isActive: pass.isActive,
        issuedAt: pass.issuedAt,
        revokedAt: pass.revokedAt,
        qrToken: rawToken,
        qrImageDataUrl,
        event: pass.eventId,
        registration: pass.registrationId,
        isDemoData: pass.isDemoData,
      };
    })
  );

  return results;
}
