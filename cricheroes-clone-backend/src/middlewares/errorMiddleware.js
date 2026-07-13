const AppError = require('../utils/appError');

/** 404 handler for unmatched routes — placed after all route mounts in app.js. */
const notFound = (req, res, next) => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
};

/** Translates known Mongoose error types into clean, operational AppErrors. */
const normalizeError = (err) => {
  if (err.name === 'CastError') {
    return new AppError(`Invalid ${err.path}: ${err.value}`, 400);
  }
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    return new AppError(`Duplicate value for ${field}. Please use another value.`, 409);
  }
  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors)
      .map((e) => e.message)
      .join(' ');
    return new AppError(message || 'Validation failed.', 400);
  }
  if (err.name === 'JsonWebTokenError') {
    return new AppError('Invalid token.', 401);
  }
  if (err.name === 'TokenExpiredError') {
    return new AppError('Token expired.', 401);
  }
  return err;
};

// eslint-disable-next-line no-unused-vars
const globalErrorHandler = (err, req, res, next) => {
  const normalized = normalizeError(err);
  const statusCode = normalized.statusCode || 500;
  const isOperational = normalized.isOperational || statusCode < 500;

  if (!isOperational) {
    console.error('[unexpected error]', err);
  }

  res.status(statusCode).json({
    success: false,
    message: isOperational ? normalized.message : 'Something went wrong on our end.',
    ...(process.env.NODE_ENV === 'development' && !isOperational ? { stack: err.stack } : {}),
  });
};

module.exports = { notFound, globalErrorHandler };
