import mongoose, { Document, Schema } from 'mongoose';

export type UserRole = 'admin' | 'club_admin' | 'organizer' | 'student' | 'judge' | 'volunteer';
export type UserStatus = 'active' | 'suspended' | 'deactivated';
export type AuthProvider = 'local' | 'google' | 'both';

export interface IUser extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  email: string;
  passwordHash?: string;
  role: UserRole;
  clubId?: mongoose.Types.ObjectId | null;
  authProvider: AuthProvider;
  googleSub?: string;
  savedEventIds: mongoose.Types.ObjectId[];
  followedClubIds: mongoose.Types.ObjectId[];
  department?: string;
  rollNumber?: string;
  phone?: string;
  bio?: string;
  status: UserStatus;
  lastLoginAt?: Date;
  isDemoData: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 160,
    },
    passwordHash: { type: String, select: false, default: '' },
    role: {
      type: String,
      enum: ['admin', 'club_admin', 'organizer', 'student', 'judge', 'volunteer'],
      default: 'student',
      required: true,
    },
    clubId: { type: Schema.Types.ObjectId, ref: 'Club', default: null },
    authProvider: {
      type: String,
      enum: ['local', 'google', 'both'],
      default: 'local',
      required: true,
    },
    googleSub: { type: String, trim: true },
    savedEventIds: [{ type: Schema.Types.ObjectId, ref: 'Event' }],
    followedClubIds: [{ type: Schema.Types.ObjectId, ref: 'Club' }],
    department: { type: String, trim: true, maxlength: 100, default: '' },
    rollNumber: { type: String, trim: true, uppercase: true, maxlength: 30 },
    phone: { type: String, trim: true, maxlength: 20, default: '' },
    bio: { type: String, trim: true, maxlength: 500, default: '' },
    status: {
      type: String,
      enum: ['active', 'suspended', 'deactivated'],
      default: 'active',
      required: true,
    },
    lastLoginAt: { type: Date },
    isDemoData: { type: Boolean, default: false },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret: Record<string, unknown>) => {
        delete ret.passwordHash;
        delete ret.__v;
        return ret;
      },
    },
  }
);

userSchema.index({ role: 1, status: 1 });
userSchema.index({ clubId: 1 });
userSchema.index(
  { rollNumber: 1 },
  {
    unique: true,
    partialFilterExpression: { rollNumber: { $type: 'string', $gt: '' } },
  }
);
userSchema.index(
  { googleSub: 1 },
  {
    unique: true,
    partialFilterExpression: { googleSub: { $type: 'string', $gt: '' } },
  }
);

export const User = mongoose.model<IUser>('User', userSchema);
