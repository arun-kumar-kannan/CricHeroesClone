const { validationResult } = require('express-validator');

/**
 * Runs after an array of express-validator chains. Collects all failures into
 * one 400 response rather than failing on the first error, so the frontend
 * form can highlight every invalid field at once.
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();

  return res.status(400).json({
    success: false,
    message: 'Validation failed.',
    errors: errors.array().map((e) => ({ field: e.path, message: e.msg })),
  });
};

module.exports = validate;
