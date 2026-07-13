const { body, param } = require('express-validator');

const createTeamValidator = [
  body('name').trim().notEmpty().withMessage('Team name is required.'),
  body('shortCode')
    .trim()
    .notEmpty()
    .withMessage('shortCode is required.')
    .isLength({ max: 4 })
    .withMessage('shortCode must be at most 4 characters.'),
  body('homeGround').optional().trim(),
];

const updateTeamValidator = [
  param('id').isMongoId().withMessage('Invalid team id.'),
  body('name').optional().trim().notEmpty().withMessage('Team name cannot be empty.'),
  body('homeGround').optional().trim(),
];

const teamIdValidator = [param('id').isMongoId().withMessage('Invalid team id.')];

const addPlayerValidator = [
  param('id').isMongoId().withMessage('Invalid team id.'),
  body('playerId').isMongoId().withMessage('Invalid playerId.'),
];

const setCaptainValidator = [
  param('id').isMongoId().withMessage('Invalid team id.'),
  body('captainId').optional().isMongoId().withMessage('Invalid captainId.'),
  body('viceCaptainId').optional().isMongoId().withMessage('Invalid viceCaptainId.'),
];

const joinRequestValidator = [
  param('id').isMongoId().withMessage('Invalid team id.'),
  body('playerId').isMongoId().withMessage('Invalid playerId.'),
];

const respondJoinRequestValidator = [
  param('id').isMongoId().withMessage('Invalid team id.'),
  param('reqId').isMongoId().withMessage('Invalid join request id.'),
  body('status').isIn(['approved', 'rejected']).withMessage('status must be approved or rejected.'),
];

module.exports = {
  createTeamValidator,
  updateTeamValidator,
  teamIdValidator,
  addPlayerValidator,
  setCaptainValidator,
  joinRequestValidator,
  respondJoinRequestValidator,
};
