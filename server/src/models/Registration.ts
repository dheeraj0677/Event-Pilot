import mongoose, { Document, Schema } from 'mongoose';

export type RegistrationStatus =
  | 'pending'
  | 'confirmed'
  | 'waitlisted'
  | 'cancelled'
  | 'attended'
  | 'absent';

export const ACTIVE_REGISTRATION_STATUSES: RegistrationStatus[] = [
  'pending',
  'confirmed',
  'waitlisted',
  'attended',
];

export interface IFormResponseItem {
  fieldId: string;
  label: string;
  type: string;
  value: string | number | boolean | string[];
}

export interface IRegistration extends Document {
  _id: mongoose.Types.ObjectId;
  registrationCode: string;
  eventId: mongoose.Types.ObjectId;
  participantId: mongoose.Types.ObjectId;
  teamId?: mongoose.Types.ObjectId | null;
  participationType: 'individual' | 'team';
  seatCount: number;
  status: RegistrationStatus;
  formResponses: IFormResponseItem[];
  confirmedAt?: Date | null;
  cancelledAt?: Date | null;
  cancelReason?: string;
  certificateCode?: string | null;
  notes?: string;
  isDemoData: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const formResponseSchema = new Schema<IFormResponseItem>(
  {
    fieldId: { type: String, required: true },
    label: { type: String, required: true },
    type: { type: String, required: true },
    value: { type: Schema.Types.Mixed, required: true },
  },
  { _id: false }
);

const registrationSchema = new Schema<IRegistration>(
  {
    registrationCode: { type: String, required: true, unique: true, uppercase: true, trim: true },
    eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
    participantId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    teamId: { type: Schema.Types.ObjectId, ref: 'Team', default: null },
    participationType: {
      type: String,
      enum: ['individual', 'team'],
      required: true,
    },
    seatCount: { type: Number, required: true, min: 1 },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'waitlisted', 'cancelled', 'attended', 'absent'],
      required: true,
      default: 'pending',
    },
    formResponses: { type: [formResponseSchema], default: [] },
    confirmedAt: { type: Date, default: null },
    cancelledAt: { type: Date, default: null },
    cancelReason: { type: String, trim: true, maxlength: 400, default: '' },
    certificateCode: { type: String, default: null },
    notes: { type: String, trim: true, maxlength: 400, default: '' },
    isDemoData: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Prevent duplicate active individual registrations per user/event
registrationSchema.index(
  { eventId: 1, participantId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      participationType: 'individual',
      status: { $in: ['pending', 'confirmed', 'waitlisted', 'attended'] },
    },
  }
);

// Prevent duplicate active team registrations per team/event
registrationSchema.index(
  { eventId: 1, teamId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      participationType: 'team',
      status: { $in: ['pending', 'confirmed', 'waitlisted', 'attended'] },
    },
  }
);

registrationSchema.index(
  { certificateCode: 1 },
  {
    unique: true,
    partialFilterExpression: { certificateCode: { $type: 'string', $gt: '' } },
  }
);

registrationSchema.index({ eventId: 1, status: 1, createdAt: 1 });
registrationSchema.index({ participantId: 1, createdAt: -1 });

export const Registration = mongoose.model<IRegistration>('Registration', registrationSchema);
