import mongoose, { Document, Schema } from 'mongoose';

export type JudgeAssignmentStatus = 'assigned' | 'active' | 'completed';

export interface IJudgeAssignment extends Document {
  _id: mongoose.Types.ObjectId;
  eventId: mongoose.Types.ObjectId;
  judgeId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  assignedBy: mongoose.Types.ObjectId;
  // Empty array means judge is allocated to evaluate ALL eligible registrations of the event
  assignedRegistrationIds: mongoose.Types.ObjectId[];
  status: JudgeAssignmentStatus;
  notes: string;
  isDemoData: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const judgeAssignmentSchema = new Schema<IJudgeAssignment>(
  {
    eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
    judgeId: { type: Schema.Types.ObjectId, ref: 'Judge', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    assignedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    assignedRegistrationIds: [{ type: Schema.Types.ObjectId, ref: 'Registration' }],
    status: {
      type: String,
      enum: ['assigned', 'active', 'completed'],
      default: 'assigned',
      required: true,
    },
    notes: { type: String, trim: true, maxlength: 500, default: '' },
    isDemoData: { type: Boolean, default: false },
  },
  { timestamps: true }
);

judgeAssignmentSchema.index({ eventId: 1, judgeId: 1 }, { unique: true });
judgeAssignmentSchema.index({ eventId: 1, userId: 1 });
judgeAssignmentSchema.index({ userId: 1, status: 1 });

export const JudgeAssignment = mongoose.model<IJudgeAssignment>(
  'JudgeAssignment',
  judgeAssignmentSchema
);
