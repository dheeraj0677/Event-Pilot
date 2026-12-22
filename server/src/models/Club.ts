import mongoose, { Document, Schema } from 'mongoose';

export type ClubStatus = 'active' | 'pending' | 'suspended';

export interface IClub extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  slug: string;
  tagline: string;
  description: string;
  categoryId?: mongoose.Types.ObjectId | null;
  logoFileId?: mongoose.Types.ObjectId | null;
  logoUrl?: string;
  officialEmail: string;
  instagramHandle?: string;
  websiteUrl?: string;
  verified: boolean;
  status: ClubStatus;
  followersCount: number;
  adminUserIds: mongoose.Types.ObjectId[];
  isDemoData: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const clubSchema = new Schema<IClub>(
  {
    name: { type: String, required: true, unique: true, trim: true, minlength: 2, maxlength: 100 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    tagline: { type: String, trim: true, maxlength: 160, default: '' },
    description: { type: String, trim: true, maxlength: 2000, default: '' },
    categoryId: { type: Schema.Types.ObjectId, ref: 'Category', default: null },
    logoFileId: { type: Schema.Types.ObjectId, default: null },
    logoUrl: { type: String, trim: true, maxlength: 600, default: '' },
    officialEmail: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 160,
    },
    instagramHandle: { type: String, trim: true, maxlength: 80, default: '' },
    websiteUrl: { type: String, trim: true, maxlength: 300, default: '' },
    verified: { type: Boolean, default: true },
    status: {
      type: String,
      enum: ['active', 'pending', 'suspended'],
      default: 'active',
      required: true,
    },
    followersCount: { type: Number, default: 0, min: 0 },
    adminUserIds: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    isDemoData: { type: Boolean, default: false },
  },
  { timestamps: true }
);

clubSchema.index({ status: 1, name: 1 });
clubSchema.index({ categoryId: 1 });

export const Club = mongoose.model<IClub>('Club', clubSchema);
