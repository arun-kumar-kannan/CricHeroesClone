const rateLimit = require('express-rate-limit');

/**
 * Applied to login/forgot-password to mitigate brute-force & credential
 * stuffing (SRS Section 16), independent of the per-user account lockout
 * implemented in authController (5 failed attempts -> 15 min lock).
 */
const authLimiter = rateLimit({
  windowMs: (Number(process.env.AUTH_RATE_LIMIT_WINDOW_MIN) || 15) * 60 * 1000,
  max: Number(process.env.AUTH_RATE_LIMIT_MAX) || 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many attempts. Please try again later.',
  },
});

/** Looser general-purpose limiter for the rest of the API. */
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = { authLimiter, generalLimiter };
