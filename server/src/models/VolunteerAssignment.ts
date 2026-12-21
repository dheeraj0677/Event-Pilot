import mongoose, { Document, Schema } from 'mongoose';

export type VolunteerTaskStatus = 'assigned' | 'in_progress' | 'completed' | 'cancelled';

export interface IVolunteerAssignment extends Document {
  _id: mongoose.Types.ObjectId;
  eventId: mongoose.Types.ObjectId;
  volunteerId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  assignedBy: mongoose.Types.ObjectId;
  roleTitle: string;
  dutyStation: string;
  shiftStart: string;
  shiftEnd: string;
  canScanQR: boolean;
  taskStatus: VolunteerTaskStatus;
  notes: string;
  isDemoData: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const volunteerAssignmentSchema = new Schema<IVolunteerAssignment>(
  {
    eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
    volunteerId: { type: Schema.Types.ObjectId, ref: 'Volunteer', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    assignedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    roleTitle: { type: String, required: true, trim: true, maxlength: 100 },
    dutyStation: { type: String, trim: true, maxlength: 120, default: 'Main Check-In Desk' },
    shiftStart: { type: String, trim: true, maxlength: 20, default: '08:30' },
    shiftEnd: { type: String, trim: true, maxlength: 20, default: '13:00' },
    canScanQR: { type: Boolean, default: true },
    taskStatus: {
      type: String,
      enum: ['assigned', 'in_progress', 'completed', 'cancelled'],
      default: 'assigned',
      required: true,
    },
    notes: { type: String, trim: true, maxlength: 500, default: '' },
    isDemoData: { type: Boolean, default: false },
  },
  { timestamps: true }
);

volunteerAssignmentSchema.index({ eventId: 1, volunteerId: 1 }, { unique: true });
volunteerAssignmentSchema.index({ userId: 1, taskStatus: 1 });
volunteerAssignmentSchema.index({ eventId: 1, userId: 1 });

export const VolunteerAssignment = mongoose.model<IVolunteerAssignment>(
  'VolunteerAssignment',
  volunteerAssignmentSchema
);
