/**
 * Operational error class — thrown deliberately by controllers/services when
 * something the client did (or a known business rule) should produce a specific
 * HTTP status + message, as opposed to an unexpected bug.
 */
class AppError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = AppError;
