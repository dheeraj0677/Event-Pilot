import mongoose, { Document, Schema } from 'mongoose';

export type WaitlistStatus =
  | 'waiting'
  | 'offered'
  | 'accepted'
  | 'declined'
  | 'expired'
  | 'cancelled'
  | 'bypassed';

export interface IWaitlistHistoryItem {
  action: string;
  actorId?: mongoose.Types.ObjectId | null;
  note: string;
  timestamp: Date;
}

export interface IWaitlistEntry extends Document {
  _id: mongoose.Types.ObjectId;
  eventId: mongoose.Types.ObjectId;
  registrationId: mongoose.Types.ObjectId;
  participantId: mongoose.Types.ObjectId;
  teamId?: mongoose.Types.ObjectId | null;
  position: number;
  seatCount: number;
  status: WaitlistStatus;
  offerSentAt?: Date | null;
  offerExpiresAt?: Date | null;
  respondedAt?: Date | null;
  history: IWaitlistHistoryItem[];
  isDemoData: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const waitlistHistorySchema = new Schema<IWaitlistHistoryItem>(
  {
    action: { type: String, required: true },
    actorId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    note: { type: String, default: '' },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const waitlistEntrySchema = new Schema<IWaitlistEntry>(
  {
    eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
    registrationId: { type: Schema.Types.ObjectId, ref: 'Registration', required: true, unique: true },
    participantId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    teamId: { type: Schema.Types.ObjectId, ref: 'Team', default: null },
    position: { type: Number, required: true, min: 1 },
    seatCount: { type: Number, required: true, min: 1 },
    status: {
      type: String,
      enum: ['waiting', 'offered', 'accepted', 'declined', 'expired', 'cancelled', 'bypassed'],
      default: 'waiting',
      required: true,
    },
    offerSentAt: { type: Date, default: null },
    offerExpiresAt: { type: Date, default: null },
    respondedAt: { type: Date, default: null },
    history: { type: [waitlistHistorySchema], default: [] },
    isDemoData: { type: Boolean, default: false },
  },
  { timestamps: true }
);

waitlistEntrySchema.index({ eventId: 1, status: 1, position: 1 });
waitlistEntrySchema.index({ status: 1, offerExpiresAt: 1 });
waitlistEntrySchema.index({ participantId: 1, status: 1 });

export const WaitlistEntry = mongoose.model<IWaitlistEntry>('WaitlistEntry', waitlistEntrySchema);
