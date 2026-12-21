import mongoose, { Document, Schema } from 'mongoose';

export interface IVolunteer extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  skills: string[];
  availabilityNote: string;
  department: string;
  isActive: boolean;
  isDemoData: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const volunteerSchema = new Schema<IVolunteer>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    skills: { type: [String], default: [] },
    availabilityNote: { type: String, trim: true, maxlength: 300, default: '' },
    department: { type: String, trim: true, maxlength: 100, default: '' },
    isActive: { type: Boolean, default: true },
    isDemoData: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const Volunteer = mongoose.model<IVolunteer>('Volunteer', volunteerSchema);
