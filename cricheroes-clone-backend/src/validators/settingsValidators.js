const { body } = require('express-validator');

const updateProfileValidator = [
  body('name').optional().trim().notEmpty().withMessage('Name cannot be empty.'),
  body('phone')
    .optional({ checkFalsy: true })
    .matches(/^\d{10}$/)
    .withMessage('Phone number must be exactly 10 digits.'),
];

const changePasswordValidator = [
  body('currentPassword').notEmpty().withMessage('currentPassword is required.'),
  body('newPassword')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters.')
    .matches(/[A-Za-z]/)
    .withMessage('Password must contain at least one letter.')
    .matches(/[0-9]/)
    .withMessage('Password must contain at least one number.'),
];

const notificationPrefsValidator = [
  body('emailEnabled').optional().isBoolean(),
  body('pushEnabled').optional().isBoolean(),
];

const deactivateValidator = [
  body('confirmText')
    .equals('DEACTIVATE')
    .withMessage('Type DEACTIVATE to confirm account deactivation.'),
];

module.exports = {
  updateProfileValidator,
  changePasswordValidator,
  notificationPrefsValidator,
  deactivateValidator,
};
