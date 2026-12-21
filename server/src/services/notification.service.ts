import mongoose, { ClientSession } from 'mongoose';
import { Notification, NotificationType, User } from '../models';
import { NotFoundError } from '../utils/errors';
import { buildPaginationMeta, parsePagination } from '../utils/pagination';
import { sendOptionalEmail } from './email.service';

export interface CreateNotificationInput {
  userId: mongoose.Types.ObjectId | string;
  eventId?: mongoose.Types.ObjectId | string | null;
  type: NotificationType;
  title: string;
  message: string;
  actionUrl?: string;
  isDemoData?: boolean;
  sendEmail?: boolean;
}

export async function createNotification(
  input: CreateNotificationInput,
  session?: ClientSession
): Promise<void> {
  const payload = {
    userId: new mongoose.Types.ObjectId(String(input.userId)),
    eventId: input.eventId ? new mongoose.Types.ObjectId(String(input.eventId)) : null,
    type: input.type,
    title: input.title,
    message: input.message,
    actionUrl: input.actionUrl || '',
    isRead: false,
    emailStatus: 'skipped' as 'skipped' | 'sent' | 'failed',
    isDemoData: input.isDemoData || false,
  };

  let createdId: mongoose.Types.ObjectId | null = null;
  if (session) {
    const [doc] = await Notification.create([payload], { session });
    createdId = doc._id;
  } else {
    const doc = await Notification.create(payload);
    createdId = doc._id;
  }

  // Only send outbound email outside transactions to avoid holding locks
  if (!session && input.sendEmail) {
    void (async () => {
      const user = await User.findById(input.userId).select('email');
      if (!user) return;
      const status = await sendOptionalEmail(user.email, `EventPilot: ${input.title}`, input.message);
      if (status !== 'skipped' && createdId) {
        await Notification.updateOne({ _id: createdId }, { $set: { emailStatus: status } });
      }
    })();
  }
}

export async function createBulkNotifications(
  inputs: CreateNotificationInput[],
  session?: ClientSession
): Promise<void> {
  if (!inputs.length) return;
  const docs = inputs.map((input) => ({
    userId: new mongoose.Types.ObjectId(String(input.userId)),
    eventId: input.eventId ? new mongoose.Types.ObjectId(String(input.eventId)) : null,
    type: input.type,
    title: input.title,
    message: input.message,
    actionUrl: input.actionUrl || '',
    isRead: false,
    emailStatus: 'skipped' as const,
    isDemoData: input.isDemoData || false,
  }));
  if (session) {
    await Notification.insertMany(docs, { session });
  } else {
    await Notification.insertMany(docs);
  }
}

export async function listUserNotifications(
  userId: string,
  query: { page?: unknown; limit?: unknown; unreadOnly?: string }
) {
  const pagination = parsePagination(query, 20, 50);
  const filter: Record<string, unknown> = { userId: new mongoose.Types.ObjectId(userId) };
  if (query.unreadOnly === 'true') {
    filter.isRead = false;
  }
  const [items, total, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip(pagination.skip)
      .limit(pagination.limit)
      .populate('eventId', 'title slug'),
    Notification.countDocuments(filter),
    Notification.countDocuments({ userId: new mongoose.Types.ObjectId(userId), isRead: false }),
  ]);
  return {
    items,
    unreadCount,
    meta: buildPaginationMeta(total, pagination),
  };
}

export async function markNotificationRead(userId: string, notificationId: string) {
  const updated = await Notification.findOneAndUpdate(
    { _id: notificationId, userId },
    { $set: { isRead: true, readAt: new Date() } },
    { new: true }
  );
  if (!updated) throw new NotFoundError('Notification not found');
  return updated;
}

export async function markAllNotificationsRead(userId: string) {
  const result = await Notification.updateMany(
    { userId, isRead: false },
    { $set: { isRead: true, readAt: new Date() } }
  );
  return { updatedCount: result.modifiedCount };
}
