const AppError = require('../utils/appError');

/**
 * requireRole(['organizer', 'admin']) — must run AFTER verifyJWT.
 * Admin is intentionally NOT auto-included here; pass 'admin' explicitly
 * wherever admins should be able to act on any resource, per the
 * permissions matrix in SRS Section 4.
 */
const requireRole = (allowedRoles = []) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Not authenticated.', 401));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError('You do not have permission to perform this action.', 403));
    }
    next();
  };
};

/**
 * requireSelfOrAdmin(paramName) — allows the request through if the
 * authenticated user's id matches req.params[paramName], OR if they're an admin.
 * Used for endpoints like PUT /players/:id where only the player themself
 * (or an admin) may edit.
 */
const requireSelfOrAdmin = (getResourceUserId) => {
  return (req, res, next) => {
    if (!req.user) return next(new AppError('Not authenticated.', 401));
    if (req.user.role === 'admin') return next();
    const resourceUserId = getResourceUserId(req);
    if (resourceUserId && resourceUserId.toString() === req.user._id.toString()) {
      return next();
    }
    return next(new AppError('You do not have permission to perform this action.', 403));
  };
};

module.exports = { requireRole, requireSelfOrAdmin };
