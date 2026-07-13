const User = require('../models/User');
const AppError = require('../utils/appError');
const catchAsync = require('../utils/catchAsync');
const { ok } = require('../utils/apiResponse');

// PUT /api/settings/profile
const updateProfile = catchAsync(async (req, res) => {
  const { name, phone } = req.body;
  const user = await User.findById(req.user._id);

  if (name !== undefined) user.name = name;
  if (phone !== undefined) user.phone = phone;
  await user.save();

  return ok(res, { user: user.toSafeJSON() });
});

// PUT /api/settings/password
const changePassword = catchAsync(async (req, res, next) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password');

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    return next(new AppError('Current password is incorrect.', 401));
  }

  user.password = newPassword;
  user.refreshTokens = []; // force re-login on all devices after a password change
  await user.save();

  return ok(res, { message: 'Password updated successfully. Please log in again.' });
});

// PUT /api/settings/notifications
const updateNotificationPrefs = catchAsync(async (req, res) => {
  const { emailEnabled, pushEnabled } = req.body;
  const user = await User.findById(req.user._id);

  if (emailEnabled !== undefined) user.preferences.emailEnabled = emailEnabled;
  if (pushEnabled !== undefined) user.preferences.pushEnabled = pushEnabled;
  await user.save();

  return ok(res, { preferences: user.preferences });
});

// DELETE /api/settings/deactivate
const deactivateAccount = catchAsync(async (req, res) => {
  const user = await User.findById(req.user._id);
  user.status = 'deactivated';
  user.refreshTokens = [];
  await user.save({ validateBeforeSave: false });

  res.clearCookie(process.env.REFRESH_TOKEN_COOKIE_NAME || 'refreshToken', { path: '/api/auth' });
  return ok(res, { message: 'Account deactivated.' });
});

module.exports = { updateProfile, changePassword, updateNotificationPrefs, deactivateAccount };
