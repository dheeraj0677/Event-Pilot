import mongoose, { Document, Schema } from 'mongoose';

export type TeamMemberRole = 'leader' | 'member';
export type TeamMemberStatus = 'active' | 'left' | 'removed';

export interface ITeamMember extends Document {
  eventId: mongoose.Types.ObjectId;
  teamId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  memberRole: TeamMemberRole;
  status: TeamMemberStatus;
  joinedAt: Date;
  isDemoData: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const teamMemberSchema = new Schema<ITeamMember>(
  {
    eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
    teamId: { type: Schema.Types.ObjectId, ref: 'Team', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    memberRole: {
      type: String,
      enum: ['leader', 'member'],
      default: 'member',
      required: true,
    },
    status: {
      type: String,
      enum: ['active', 'left', 'removed'],
      default: 'active',
      required: true,
    },
    joinedAt: { type: Date, default: Date.now },
    isDemoData: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Prevent a student from belonging to multiple active teams in the same event
teamMemberSchema.index(
  { eventId: 1, userId: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'active' },
  }
);
teamMemberSchema.index({ teamId: 1, status: 1 });
teamMemberSchema.index({ userId: 1, status: 1 });

export const TeamMember = mongoose.model<ITeamMember>('TeamMember', teamMemberSchema);
