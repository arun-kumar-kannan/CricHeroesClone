const jwt = require('jsonwebtoken');
const crypto = require('crypto');

/**
 * Access token: short-lived, sent in the Authorization: Bearer header,
 * carries { id, role } so authMiddleware/roleMiddleware don't need a DB hit
 * just to check the role (though authMiddleware still re-fetches the user
 * to confirm status === 'active' and the role hasn't changed since issue).
 */
const generateAccessToken = (user) => {
  return jwt.sign({ id: user._id.toString(), role: user.role }, process.env.JWT_ACCESS_SECRET, {
    expiresIn: process.env.ACCESS_TOKEN_EXPIRY || '15m',
  });
};

/**
 * Refresh token: long-lived, stored as an httpOnly cookie. We also persist a
 * hash of it on the user document so it can be individually revoked (logout)
 * and so rotation can detect reuse of an already-consumed token.
 */
const generateRefreshToken = (user) => {
  const jti = crypto.randomBytes(16).toString('hex');
  const token = jwt.sign(
    { id: user._id.toString(), jti },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.REFRESH_TOKEN_EXPIRY || '7d' }
  );
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  return { token, tokenHash, jti };
};

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

const REFRESH_EXPIRY_MS = 7 * 24 * 60 * 60 * 1000; // fallback: 7 days

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  hashToken,
  REFRESH_EXPIRY_MS,
};
