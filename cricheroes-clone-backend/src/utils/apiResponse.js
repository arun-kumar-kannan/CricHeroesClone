/**
 * Thin, consistent response helpers so every controller returns the same shape.
 * Success:  { success: true, ...data }
 * Error:    handled centrally by errorMiddleware.js
 */
const ok = (res, data = {}, statusCode = 200) => {
  return res.status(statusCode).json({ success: true, ...data });
};

const created = (res, data = {}) => ok(res, data, 201);

module.exports = { ok, created };
