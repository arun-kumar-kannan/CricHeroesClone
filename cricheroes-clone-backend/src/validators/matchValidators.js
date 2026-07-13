const { body, param } = require('express-validator');
const { EXTRA_TYPES, DISMISSAL_TYPES } = require('../models/Delivery');

const matchIdValidator = [param('id').isMongoId().withMessage('Invalid match id.')];

const createMatchValidator = [
  body('teamA').isMongoId().withMessage('Invalid teamA id.'),
  body('teamB').isMongoId().withMessage('Invalid teamB id.'),
  body('venue').trim().notEmpty().withMessage('venue is required.'),
  body('scheduledAt').isISO8601().withMessage('scheduledAt must be a valid date.'),
  body('oversPerInnings').optional().isInt({ min: 1, max: 50 }),
  body('tournament').optional().isMongoId().withMessage('Invalid tournament id.'),
];

const tossValidator = [
  param('id').isMongoId().withMessage('Invalid match id.'),
  body('winnerTeamId').isMongoId().withMessage('Invalid winnerTeamId.'),
  body('decision').isIn(['Bat', 'Bowl']).withMessage('decision must be Bat or Bowl.'),
];

const squadValidator = [
  param('id').isMongoId().withMessage('Invalid match id.'),
  body('teamId').isMongoId().withMessage('Invalid teamId.'),
  body('playingXI').isArray({ min: 1 }).withMessage('playingXI must be a non-empty array of player ids.'),
  body('playingXI.*').isMongoId().withMessage('playingXI must contain valid player ids.'),
];

const resultValidator = [
  param('id').isMongoId().withMessage('Invalid match id.'),
  body('winnerTeamId').optional({ nullable: true }).isMongoId().withMessage('Invalid winnerTeamId.'),
  body('margin').optional().isString(),
  body('manOfTheMatch').optional({ nullable: true }).isMongoId().withMessage('Invalid manOfTheMatch id.'),
  body('isTie').optional().isBoolean(),
  body('isNoResult').optional().isBoolean(),
];

const batsmenValidator = [
  param('id').isMongoId().withMessage('Invalid match id.'),
  body('striker').isMongoId().withMessage('Invalid striker id.'),
  body('nonStriker').isMongoId().withMessage('Invalid nonStriker id.'),
];

const bowlerValidator = [
  param('id').isMongoId().withMessage('Invalid match id.'),
  body('bowlerId').isMongoId().withMessage('Invalid bowlerId.'),
];

const deliveryValidator = [
  param('id').isMongoId().withMessage('Invalid match id.'),
  body('runs').isInt({ min: 0, max: 6 }).withMessage('runs must be an integer between 0 and 6.'),
  body('extraType').optional().isIn(EXTRA_TYPES).withMessage(`extraType must be one of: ${EXTRA_TYPES.join(', ')}`),
  body('isWicket').optional().isBoolean(),
  body('dismissalType').optional({ nullable: true }).isIn(DISMISSAL_TYPES).withMessage(`dismissalType must be one of: ${DISMISSAL_TYPES.join(', ')}`),
  body('dismissedPlayer').optional({ nullable: true }).isMongoId(),
  body('fielders').optional().isArray(),
];

module.exports = {
  matchIdValidator,
  createMatchValidator,
  tossValidator,
  squadValidator,
  resultValidator,
  batsmenValidator,
  bowlerValidator,
  deliveryValidator,
};
