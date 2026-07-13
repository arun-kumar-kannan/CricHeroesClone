const Notification = require('../models/Notification');

/**
 * Persists a notification and, if Socket.IO is running, pushes it in real
 * time to the recipient's personal room (`user:<userId>`), per SRS 6.15 / 8.13.
 * `getIO` is required lazily to avoid a circular require at module-load time
 * (config/socket.js -> sockets/matchSocket.js -> ... -> this file).
 */
const notifyUser = async ({ userId, type, message, entityType = null, entityId = null }) => {
  const notification = await Notification.create({
    user: userId,
    type,
    message,
    relatedEntity: { entityType, entityId },
  });

  try {
    const { getIO } = require('../config/socket');
    const io = getIO();
    io.to(`user:${userId}`).emit('notification:new', {
      _id: notification._id,
      type: notification.type,
      message: notification.message,
      relatedEntity: notification.relatedEntity,
      isRead: notification.isRead,
      createdAt: notification.createdAt,
    });
  } catch (err) {
    // Socket.IO not initialized (e.g. running in a test/CLI context) — the
    // notification is still persisted and will show up next time the user
    // fetches GET /notifications.
  }

  return notification;
};

/** Convenience helper to notify several users with the same message at once. */
const notifyUsers = async (userIds, payload) => {
  return Promise.all(userIds.map((userId) => notifyUser({ ...payload, userId })));
};

module.exports = { notifyUser, notifyUsers };
