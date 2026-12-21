import mongoose, { Document, Schema } from 'mongoose';

export type NotificationType =
  | 'reg_confirmed'
  | 'waitlist_added'
  | 'waitlist_offered'
  | 'waitlist_expired'
  | 'reg_cancelled'
  | 'event_updated'
  | 'event_reminder'
  | 'qr_ready'
  | 'attendance_marked'
  | 'judge_assigned'
  | 'volunteer_assigned'
  | 'results_published';

export interface INotification extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  eventId?: mongoose.Types.ObjectId | null;
  type: NotificationType;
  title: string;
  message: string;
  actionUrl?: string;
  isRead: boolean;
  readAt?: Date | null;
  emailStatus: 'skipped' | 'sent' | 'failed';
  isDemoData: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    eventId: { type: Schema.Types.ObjectId, ref: 'Event', default: null },
    type: {
      type: String,
      enum: [
        'reg_confirmed',
        'waitlist_added',
        'waitlist_offered',
        'waitlist_expired',
        'reg_cancelled',
        'event_updated',
        'event_reminder',
        'qr_ready',
        'attendance_marked',
        'judge_assigned',
        'volunteer_assigned',
        'results_published',
      ],
      required: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    message: { type: String, required: true, trim: true, maxlength: 1000 },
    actionUrl: { type: String, trim: true, maxlength: 300, default: '' },
    isRead: { type: Boolean, default: false },
    readAt: { type: Date, default: null },
    emailStatus: {
      type: String,
      enum: ['skipped', 'sent', 'failed'],
      default: 'skipped',
    },
    isDemoData: { type: Boolean, default: false },
  },
  { timestamps: true }
);

notificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, createdAt: -1 });

export const Notification = mongoose.model<INotification>('Notification', notificationSchema);
