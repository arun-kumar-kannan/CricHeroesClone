const jwt = require('jsonwebtoken');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/appError');
const User = require('../models/User');

/**
 * Verifies the access token from the Authorization: Bearer header, attaches
 * the authenticated user to req.user. This is the actual security boundary —
 * frontend route guards are UX-only (SRS Section 16).
 */
const verifyJWT = catchAsync(async (req, res, next) => {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    return next(new AppError('Not authenticated. Please log in.', 401));
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
  } catch (err) {
    return next(new AppError('Session expired or invalid token.', 401));
  }

  const user = await User.findById(decoded.id);
  if (!user) {
    return next(new AppError('User belonging to this token no longer exists.', 401));
  }
  if (user.status === 'suspended') {
    return next(new AppError('Your account has been suspended.', 403));
  }
  if (user.status === 'deactivated') {
    return next(new AppError('This account has been deactivated.', 403));
  }

  req.user = user;
  next();
});

/**
 * Like verifyJWT, but does not fail the request if no/invalid token is present.
 * Useful for endpoints that are public but behave differently when authenticated
 * (e.g. showing "you already requested to join" on a team page).
 */
const optionalAuth = catchAsync(async (req, res, next) => {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) return next();

  try {
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    const user = await User.findById(decoded.id);
    if (user && user.status === 'active') {
      req.user = user;
    }
  } catch (err) {
    // ignore — request proceeds unauthenticated
  }
  next();
});

module.exports = { verifyJWT, optionalAuth };
