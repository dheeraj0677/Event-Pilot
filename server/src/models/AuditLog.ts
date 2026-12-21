import mongoose, { Document, Schema } from 'mongoose';

export interface IAuditLog extends Document {
  _id: mongoose.Types.ObjectId;
  actorId?: mongoose.Types.ObjectId | null;
  actorRole: string;
  action: string;
  entityType: string;
  entityId?: string;
  eventId?: mongoose.Types.ObjectId | null;
  metadata: Record<string, unknown>;
  ipHash?: string;
  userAgent?: string;
  isDemoData: boolean;
  createdAt: Date;
}

const auditLogSchema = new Schema<IAuditLog>(
  {
    actorId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    actorRole: { type: String, required: true, default: 'system' },
    action: { type: String, required: true, index: true },
    entityType: { type: String, required: true },
    entityId: { type: String, default: '' },
    eventId: { type: Schema.Types.ObjectId, ref: 'Event', default: null },
    metadata: { type: Schema.Types.Mixed, default: {} },
    ipHash: { type: String, default: '' },
    userAgent: { type: String, default: '', maxlength: 300 },
    isDemoData: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ eventId: 1, createdAt: -1 });
auditLogSchema.index({ actorId: 1, createdAt: -1 });

export const AuditLog = mongoose.model<IAuditLog>('AuditLog', auditLogSchema);
