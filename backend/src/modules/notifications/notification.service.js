import { Notification } from '../../models/Notification.js';
import { Company } from '../../models/Company.js';
import { ApiError } from '../../utils/ApiError.js';
import { buildPagination } from '../../utils/pagination.js';

// Failures are logged rather than thrown. A notification problem must never undo a decision that has already been committed.
export const notify = async ({ recipient, type, title, message, link = '' }) => {
  try {
    await Notification.create({ recipient, type, title, message, link });
  } catch (error) {
    console.error('Notification failed:', error.message);
  }
};

// Companies are notified through their owner account.
export const notifyCompany = async (companyId, payload) => {
  const company = await Company.findById(companyId).select('owner').lean();
  if (company) await notify({ recipient: company.owner, ...payload });
};

export const listNotifications = async (userId, { page, limit, unreadOnly }) => {
  const filter = { recipient: userId };
  if (unreadOnly) filter.read = false;

  const [notifications, total] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Notification.countDocuments(filter),
  ]);

  return { notifications, pagination: buildPagination({ page, limit, total }) };
};

export const unreadCount = (userId) => Notification.countDocuments({ recipient: userId, read: false });

// Scoped to the recipient, so one user cannot mark another user's notifications as read.
export const markRead = async (userId, id) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: id, recipient: userId },
    { read: true, readAt: new Date() },
    { new: true }
  ).lean();
  if (!notification) throw new ApiError(404, 'Notification not found');
  return notification;
};

export const markAllRead = async (userId) => {
  const result = await Notification.updateMany(
    { recipient: userId, read: false },
    { read: true, readAt: new Date() }
  );
  return result.modifiedCount;
};