const crypto = require('crypto');
const User = require('../models/User');
const Player = require('../models/Player');
const AppError = require('../utils/appError');
const catchAsync = require('../utils/catchAsync');
const { ok, created } = require('../utils/apiResponse');
const sendEmail = require('../utils/sendEmail');
const {
  generateAccessToken,
  generateRefreshToken,
  hashToken,
} = require('../utils/generateTokens');

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000; // 15 minutes
const REFRESH_COOKIE_NAME = process.env.REFRESH_TOKEN_COOKIE_NAME || 'refreshToken';

const refreshCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: '/api/auth',
});

const issueTokensForUser = async (user, res) => {
  const accessToken = generateAccessToken(user);
  const { token: refreshToken, tokenHash } = generateRefreshToken(user);

  user.refreshTokens = user.refreshTokens || [];
  user.refreshTokens.push({
    tokenHash,
    createdAt: new Date(),
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  });
  // Cap stored sessions to the most recent 10 to avoid unbounded growth.
  if (user.refreshTokens.length > 10) {
    user.refreshTokens = user.refreshTokens.slice(-10);
  }
  await user.save({ validateBeforeSave: false });

  res.cookie(REFRESH_COOKIE_NAME, refreshToken, refreshCookieOptions());
  return accessToken;
};

// POST /api/auth/register
const register = catchAsync(async (req, res, next) => {
  const { name, email, password, role, phone } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    return next(new AppError('An account with this email already exists.', 409));
  }

  const user = await User.create({
    name,
    email,
    password,
    role: role || 'player',
    phone,
  });

  if (user.role === 'player') {
    await Player.create({ user: user._id });
  }

  const verificationToken = crypto.randomBytes(32).toString('hex');
  user.emailVerificationToken = hashToken(verificationToken);
  user.emailVerificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
  await user.save({ validateBeforeSave: false });

  const verifyUrl = `${process.env.CLIENT_URL}/verify-email/${verificationToken}`;
  await sendEmail({
    to: user.email,
    subject: 'Verify your CricHeroes Clone account',
    text: `Welcome to CricHeroes Clone! Verify your email: ${verifyUrl}`,
    html: `<p>Welcome to CricHeroes Clone!</p><p><a href="${verifyUrl}">Click here to verify your email</a> (expires in 24 hours).</p>`,
  });

  return created(res, {
    user: user.toSafeJSON(),
    message: 'Registration successful. Please check your email to verify your account.',
  });
});

// POST /api/auth/login
const login = catchAsync(async (req, res, next) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select(
    '+password +failedLoginAttempts +lockUntil'
  );

  if (!user) {
    return next(new AppError('Invalid email or password.', 401));
  }

  if (user.isLocked()) {
    const minutesLeft = Math.ceil((user.lockUntil - Date.now()) / 60000);
    return next(
      new AppError(
        `Account locked due to too many failed attempts. Try again in ${minutesLeft} minute(s).`,
        423
      )
    );
  }

  if (user.status === 'suspended') {
    return next(new AppError('Your account has been suspended.', 403));
  }
  if (user.status === 'deactivated') {
    return next(new AppError('This account has been deactivated.', 403));
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;
    if (user.failedLoginAttempts >= MAX_FAILED_ATTEMPTS) {
      user.lockUntil = new Date(Date.now() + LOCK_DURATION_MS);
      user.failedLoginAttempts = 0;
    }
    await user.save({ validateBeforeSave: false });
    return next(new AppError('Invalid email or password.', 401));
  }

  user.failedLoginAttempts = 0;
  user.lockUntil = undefined;

  const accessToken = await issueTokensForUser(user, res);

  return ok(res, { accessToken, user: user.toSafeJSON() });
});

// POST /api/auth/logout
const logout = catchAsync(async (req, res) => {
  const token = req.cookies?.[REFRESH_COOKIE_NAME];
  if (token) {
    try {
      const tokenHash = hashToken(token);
      await User.updateOne(
        { _id: req.user._id },
        { $pull: { refreshTokens: { tokenHash } } }
      );
    } catch (err) {
      // ignore malformed cookie on logout
    }
  }
  res.clearCookie(REFRESH_COOKIE_NAME, { path: '/api/auth' });
  return ok(res, { message: 'Logged out successfully.' });
});

// POST /api/auth/refresh
const refresh = catchAsync(async (req, res, next) => {
  const token = req.cookies?.[REFRESH_COOKIE_NAME];
  if (!token) {
    return next(new AppError('No refresh token provided.', 401));
  }

  const jwt = require('jsonwebtoken');
  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
  } catch (err) {
    return next(new AppError('Refresh token invalid or expired. Please log in again.', 401));
  }

  const user = await User.findById(decoded.id);
  if (!user) {
    return next(new AppError('User no longer exists.', 401));
  }

  const tokenHash = hashToken(token);
  const stored = (user.refreshTokens || []).find((t) => t.tokenHash === tokenHash);
  if (!stored) {
    // Token not recognized — could be reuse of an already-rotated/revoked token.
    return next(new AppError('Refresh token has been revoked. Please log in again.', 401));
  }

  // Rotate: remove the consumed token, issue a fresh pair.
  user.refreshTokens = user.refreshTokens.filter((t) => t.tokenHash !== tokenHash);
  const accessToken = await issueTokensForUser(user, res);

  return ok(res, { accessToken });
});

// POST /api/auth/forgot-password
const forgotPassword = catchAsync(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email });

  // Always return a generic success message so this endpoint can't be used to
  // enumerate which emails have accounts.
  const genericMessage = 'If an account with that email exists, a reset link has been sent.';

  if (!user) {
    return ok(res, { message: genericMessage });
  }

  const resetToken = crypto.randomBytes(32).toString('hex');
  user.passwordResetToken = hashToken(resetToken);
  user.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
  await user.save({ validateBeforeSave: false });

  const resetUrl = `${process.env.CLIENT_URL}/reset-password/${resetToken}`;
  await sendEmail({
    to: user.email,
    subject: 'Reset your CricHeroes Clone password',
    text: `Reset your password: ${resetUrl} (expires in 1 hour). If you didn't request this, ignore this email.`,
    html: `<p><a href="${resetUrl}">Click here to reset your password</a> (expires in 1 hour).</p><p>If you didn't request this, you can safely ignore this email.</p>`,
  });

  return ok(res, { message: genericMessage });
});

// POST /api/auth/reset-password
const resetPassword = catchAsync(async (req, res, next) => {
  const { token, newPassword } = req.body;
  const tokenHash = hashToken(token);

  const user = await User.findOne({
    passwordResetToken: tokenHash,
    passwordResetExpires: { $gt: new Date() },
  }).select('+passwordResetToken +passwordResetExpires');

  if (!user) {
    return next(new AppError('Reset link is invalid or has expired.', 400));
  }

  user.password = newPassword;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  user.refreshTokens = []; // force re-login everywhere after a password reset
  await user.save();

  return ok(res, { message: 'Password has been reset. Please log in with your new password.' });
});

// GET /api/auth/verify-email/:token
const verifyEmail = catchAsync(async (req, res, next) => {
  const { token } = req.params;
  const tokenHash = hashToken(token);

  const user = await User.findOne({
    emailVerificationToken: tokenHash,
    emailVerificationExpires: { $gt: new Date() },
  }).select('+emailVerificationToken +emailVerificationExpires');

  if (!user) {
    return next(new AppError('Verification link is invalid or has expired.', 400));
  }

  user.isVerified = true;
  user.emailVerificationToken = undefined;
  user.emailVerificationExpires = undefined;
  await user.save({ validateBeforeSave: false });

  return ok(res, { message: 'Email verified successfully.' });
});

// GET /api/auth/me
const me = catchAsync(async (req, res) => {
  return ok(res, { user: req.user.toSafeJSON() });
});

module.exports = {
  register,
  login,
  logout,
  refresh,
  forgotPassword,
  resetPassword,
  verifyEmail,
  me,
};
