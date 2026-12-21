import mongoose, { Document, Schema } from 'mongoose';

export type AttendanceMethod = 'qr_scan' | 'manual_search' | 'admin_correction';
export type AttendanceStatus = 'present' | 'revoked' | 'corrected';

export interface IAttendanceCorrection {
  actorId: mongoose.Types.ObjectId;
  reason: string;
  previousStatus: string;
  newStatus: string;
  at: Date;
}

export interface IAttendanceRecord extends Document {
  _id: mongoose.Types.ObjectId;
  eventId: mongoose.Types.ObjectId;
  registrationId: mongoose.Types.ObjectId;
  qrPassId?: mongoose.Types.ObjectId | null;
  checkedInBy: mongoose.Types.ObjectId;
  method: AttendanceMethod;
  checkedInAt: Date;
  status: AttendanceStatus;
  note?: string;
  corrections: IAttendanceCorrection[];
  isDemoData: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const correctionSchema = new Schema<IAttendanceCorrection>(
  {
    actorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    reason: { type: String, required: true, maxlength: 500 },
    previousStatus: { type: String, required: true },
    newStatus: { type: String, required: true },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const attendanceRecordSchema = new Schema<IAttendanceRecord>(
  {
    eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
    // Hard DB uniqueness prevents duplicate check-ins even under simultaneous scans
    registrationId: { type: Schema.Types.ObjectId, ref: 'Registration', required: true, unique: true },
    qrPassId: { type: Schema.Types.ObjectId, ref: 'QRPass', default: null },
    checkedInBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    method: {
      type: String,
      enum: ['qr_scan', 'manual_search', 'admin_correction'],
      required: true,
    },
    checkedInAt: { type: Date, default: Date.now, required: true },
    status: {
      type: String,
      enum: ['present', 'revoked', 'corrected'],
      default: 'present',
      required: true,
    },
    note: { type: String, trim: true, maxlength: 400, default: '' },
    corrections: { type: [correctionSchema], default: [] },
    isDemoData: { type: Boolean, default: false },
  },
  { timestamps: true }
);

attendanceRecordSchema.index({ eventId: 1, checkedInAt: -1 });
attendanceRecordSchema.index({ checkedInBy: 1, checkedInAt: -1 });

export const AttendanceRecord = mongoose.model<IAttendanceRecord>(
  'AttendanceRecord',
  attendanceRecordSchema
);
