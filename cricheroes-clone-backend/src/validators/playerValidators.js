const { body, query, param } = require('express-validator');
const { BATTING_STYLES, BOWLING_STYLES } = require('../models/Player');

const updatePlayerValidator = [
  param('id').isMongoId().withMessage('Invalid player id.'),
  body('battingStyle').optional().isIn(BATTING_STYLES).withMessage(`battingStyle must be one of: ${BATTING_STYLES.join(', ')}`),
  body('bowlingStyle').optional().isIn(BOWLING_STYLES).withMessage(`bowlingStyle must be one of: ${BOWLING_STYLES.join(', ')}`),
  body('jerseyNumber').optional().isInt({ min: 0, max: 999 }).withMessage('jerseyNumber must be a number.'),
  body('dob').optional().isISO8601().withMessage('dob must be a valid date.'),
];

const searchPlayerValidator = [
  query('query').trim().isLength({ min: 2 }).withMessage('Search query must be at least 2 characters.'),
];

const playerIdValidator = [param('id').isMongoId().withMessage('Invalid player id.')];

module.exports = { updatePlayerValidator, searchPlayerValidator, playerIdValidator };
