import mongoose, { ClientSession } from 'mongoose';
import { AuditLog } from '../models';
import { sha256 } from '../utils/crypto';

export interface AuditInput {
  actorId?: mongoose.Types.ObjectId | string | null;
  actorRole?: string;
  action: string;
  entityType: string;
  entityId?: string | mongoose.Types.ObjectId;
  eventId?: mongoose.Types.ObjectId | string | null;
  metadata?: Record<string, unknown>;
  ip?: string;
  userAgent?: string;
  isDemoData?: boolean;
}

export async function recordAudit(input: AuditInput, session?: ClientSession): Promise<void> {
  const doc = {
    actorId: input.actorId ? new mongoose.Types.ObjectId(String(input.actorId)) : null,
    actorRole: input.actorRole || 'system',
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId ? String(input.entityId) : '',
    eventId: input.eventId ? new mongoose.Types.ObjectId(String(input.eventId)) : null,
    metadata: input.metadata || {},
    ipHash: input.ip ? sha256(input.ip).slice(0, 16) : '',
    userAgent: (input.userAgent || '').slice(0, 300),
    isDemoData: input.isDemoData || false,
  };
  if (session) {
    await AuditLog.create([doc], { session });
  } else {
    await AuditLog.create(doc);
  }
}
