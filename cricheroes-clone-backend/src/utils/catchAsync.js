/**
 * Wraps an async Express handler so rejected promises are forwarded to
 * errorMiddleware via next(err), instead of needing a try/catch in every controller.
 */
const catchAsync = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = catchAsync;
