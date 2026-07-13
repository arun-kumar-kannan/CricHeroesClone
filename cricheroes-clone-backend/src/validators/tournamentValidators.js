const { body, param } = require('express-validator');
const { FORMATS, SPORT_VARIANTS } = require('../models/Tournament');

const createTournamentValidator = [
  body('name').trim().notEmpty().withMessage('Tournament name is required.'),
  body('format').isIn(FORMATS).withMessage(`format must be one of: ${FORMATS.join(', ')}`),
  body('sportVariant').optional().isIn(SPORT_VARIANTS).withMessage(`sportVariant must be one of: ${SPORT_VARIANTS.join(', ')}`),
  body('oversPerInnings').isInt({ min: 1, max: 50 }).withMessage('oversPerInnings must be between 1 and 50.'),
  body('startDate').isISO8601().withMessage('startDate must be a valid date.'),
  body('endDate').isISO8601().withMessage('endDate must be a valid date.'),
  body('venues').optional().isArray().withMessage('venues must be an array of strings.'),
  body('maxSquadSize').optional().isInt({ min: 1 }).withMessage('maxSquadSize must be a positive integer.'),
];

const updateTournamentValidator = [
  param('id').isMongoId().withMessage('Invalid tournament id.'),
  body('startDate').optional().isISO8601().withMessage('startDate must be a valid date.'),
  body('endDate').optional().isISO8601().withMessage('endDate must be a valid date.'),
  body('oversPerInnings').optional().isInt({ min: 1, max: 50 }).withMessage('oversPerInnings must be between 1 and 50.'),
];

const tournamentIdValidator = [param('id').isMongoId().withMessage('Invalid tournament id.')];

const applyTeamValidator = [
  param('id').isMongoId().withMessage('Invalid tournament id.'),
  body('teamId').isMongoId().withMessage('Invalid teamId.'),
];

const respondApplicationValidator = [
  param('id').isMongoId().withMessage('Invalid tournament id.'),
  param('teamId').isMongoId().withMessage('Invalid teamId.'),
  body('status').isIn(['approved', 'rejected']).withMessage('status must be approved or rejected.'),
];

const publishValidator = [
  param('id').isMongoId().withMessage('Invalid tournament id.'),
  body('isPublished').isBoolean().withMessage('isPublished must be a boolean.'),
];

module.exports = {
  createTournamentValidator,
  updateTournamentValidator,
  tournamentIdValidator,
  applyTeamValidator,
  respondApplicationValidator,
  publishValidator,
};
