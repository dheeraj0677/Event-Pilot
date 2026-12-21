import mongoose, { Document, Schema } from 'mongoose';

export type TeamStatus = 'forming' | 'registered' | 'disbanded';

export interface ITeam extends Document {
  _id: mongoose.Types.ObjectId;
  eventId: mongoose.Types.ObjectId;
  name: string;
  inviteCode: string;
  leaderId: mongoose.Types.ObjectId;
  maxSize: number;
  isLocked: boolean;
  status: TeamStatus;
  isDemoData: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const teamSchema = new Schema<ITeam>(
  {
    eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    inviteCode: { type: String, required: true, unique: true, uppercase: true, trim: true },
    leaderId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    maxSize: { type: Number, required: true, min: 2, max: 20 },
    isLocked: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ['forming', 'registered', 'disbanded'],
      default: 'forming',
      required: true,
    },
    isDemoData: { type: Boolean, default: false },
  },
  { timestamps: true }
);

teamSchema.index(
  { eventId: 1, name: 1 },
  {
    unique: true,
    collation: { locale: 'en', strength: 2 },
    partialFilterExpression: { status: { $in: ['forming', 'registered'] } },
  }
);
teamSchema.index({ eventId: 1, leaderId: 1 });

export const Team = mongoose.model<ITeam>('Team', teamSchema);
