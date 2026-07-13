const express = require('express');
const teamController = require('../controllers/teamController');
const { verifyJWT } = require('../middlewares/authMiddleware');
const { requireRole } = require('../middlewares/roleMiddleware');
const validate = require('../middlewares/validateMiddleware');
const { uploadTeamLogo } = require('../middlewares/uploadMiddleware');
const {
  createTeamValidator,
  updateTeamValidator,
  teamIdValidator,
  addPlayerValidator,
  setCaptainValidator,
  joinRequestValidator,
  respondJoinRequestValidator,
} = require('../validators/teamValidators');

const router = express.Router();

router.post(
  '/',
  verifyJWT,
  requireRole(['teamManager', 'admin']),
  createTeamValidator,
  validate,
  teamController.createTeam
);

router.get('/:id', teamIdValidator, validate, teamController.getTeam);
router.put('/:id', verifyJWT, updateTeamValidator, validate, teamController.updateTeam);
router.delete('/:id', verifyJWT, teamIdValidator, validate, teamController.deleteTeam);
router.post('/:id/logo', verifyJWT, uploadTeamLogo, teamController.uploadTeamLogo);

router.post('/:id/players', verifyJWT, addPlayerValidator, validate, teamController.addPlayer);
router.delete('/:id/players/:playerId', verifyJWT, teamController.removePlayer);
router.put('/:id/captain', verifyJWT, setCaptainValidator, validate, teamController.setCaptain);

router.get('/:id/stats', teamIdValidator, validate, teamController.getTeamStats);
router.get('/:id/stats/overview', teamIdValidator, validate, teamController.getTeamStats);
router.get('/:id/stats/head-to-head/:opponentId', teamController.getHeadToHead);
router.get('/:id/fixtures', teamIdValidator, validate, teamController.getTeamFixtures);

router.post(
  '/:id/join-requests',
  verifyJWT,
  joinRequestValidator,
  validate,
  teamController.createJoinRequest
);
router.put(
  '/:id/join-requests/:reqId',
  verifyJWT,
  respondJoinRequestValidator,
  validate,
  teamController.respondJoinRequest
);

module.exports = router;
