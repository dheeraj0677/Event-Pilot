import mongoose, { Document, Schema } from 'mongoose';

export interface IQRPass extends Document {
  _id: mongoose.Types.ObjectId;
  eventId: mongoose.Types.ObjectId;
  registrationId: mongoose.Types.ObjectId;
  participantId: mongoose.Types.ObjectId;
  tokenHash: string;
  tokenCiphertext: string;
  issuedAt: Date;
  revokedAt?: Date | null;
  revokeReason?: string;
  isActive: boolean;
  isDemoData: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const qrPassSchema = new Schema<IQRPass>(
  {
    eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
    registrationId: { type: Schema.Types.ObjectId, ref: 'Registration', required: true, unique: true },
    participantId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    tokenHash: { type: String, required: true, unique: true },
    tokenCiphertext: { type: String, required: true, select: false },
    issuedAt: { type: Date, default: Date.now },
    revokedAt: { type: Date, default: null },
    revokeReason: { type: String, default: '' },
    isActive: { type: Boolean, default: true },
    isDemoData: { type: Boolean, default: false },
  },
  { timestamps: true }
);

qrPassSchema.index({ eventId: 1, isActive: 1 });
qrPassSchema.index({ participantId: 1, isActive: 1 });

export const QRPass = mongoose.model<IQRPass>('QRPass', qrPassSchema);
