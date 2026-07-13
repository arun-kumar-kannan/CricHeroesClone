const Notification = require('../models/Notification');
const AppError = require('../utils/appError');
const catchAsync = require('../utils/catchAsync');
const { ok } = require('../utils/apiResponse');

// GET /api/notifications
const listNotifications = catchAsync(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, parseInt(req.query.limit, 10) || 20);

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Notification.countDocuments({ user: req.user._id }),
    Notification.countDocuments({ user: req.user._id, isRead: false }),
  ]);

  return ok(res, { notifications, total, page, limit, unreadCount });
});

// PUT /api/notifications/:id/read
const markAsRead = catchAsync(async (req, res, next) => {
  const notification = await Notification.findById(req.params.id);
  if (!notification) return next(new AppError('Notification not found.', 404));
  if (notification.user.toString() !== req.user._id.toString()) {
    return next(new AppError('You may only mark your own notifications as read.', 403));
  }
  notification.isRead = true;
  await notification.save();
  return ok(res, { notification });
});

// PUT /api/notifications/read-all
const markAllAsRead = catchAsync(async (req, res) => {
  await Notification.updateMany({ user: req.user._id, isRead: false }, { isRead: true });
  return ok(res, { message: 'All notifications marked as read.' });
});

module.exports = { listNotifications, markAsRead, markAllAsRead };
