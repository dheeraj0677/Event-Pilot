import mongoose, { Document, Schema } from 'mongoose';

export interface IJudge extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  expertise: string[];
  affiliation: string;
  designation: string;
  isActive: boolean;
  isDemoData: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const judgeSchema = new Schema<IJudge>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    expertise: { type: [String], default: [] },
    affiliation: { type: String, trim: true, maxlength: 120, default: 'VIT-AP University' },
    designation: { type: String, trim: true, maxlength: 100, default: '' },
    isActive: { type: Boolean, default: true },
    isDemoData: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const Judge = mongoose.model<IJudge>('Judge', judgeSchema);
