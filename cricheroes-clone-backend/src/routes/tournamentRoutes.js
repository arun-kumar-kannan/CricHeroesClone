const express = require('express');
const tournamentController = require('../controllers/tournamentController');
const statsController = require('../controllers/statsController');
const { verifyJWT } = require('../middlewares/authMiddleware');
const { requireRole } = require('../middlewares/roleMiddleware');
const validate = require('../middlewares/validateMiddleware');
const { uploadTournamentBanner } = require('../middlewares/uploadMiddleware');
const {
  createTournamentValidator,
  updateTournamentValidator,
  tournamentIdValidator,
  applyTeamValidator,
  respondApplicationValidator,
  publishValidator,
} = require('../validators/tournamentValidators');

const router = express.Router();

router.post(
  '/',
  verifyJWT,
  requireRole(['organizer', 'admin']),
  createTournamentValidator,
  validate,
  tournamentController.createTournament
);

router.get('/', tournamentController.listTournaments);
router.get('/:id', tournamentIdValidator, validate, tournamentController.getTournament);
router.put('/:id', verifyJWT, updateTournamentValidator, validate, tournamentController.updateTournament);
router.delete('/:id', verifyJWT, tournamentIdValidator, validate, tournamentController.deleteTournament);

router.post('/:id/banner', verifyJWT, uploadTournamentBanner, tournamentController.uploadBanner);
router.put('/:id/publish', verifyJWT, publishValidator, validate, tournamentController.publishTournament);

router.post('/:id/teams', verifyJWT, applyTeamValidator, validate, tournamentController.applyTeam);
router.get('/:id/applications', tournamentController.listApplications);
router.put(
  '/:id/teams/:teamId',
  verifyJWT,
  respondApplicationValidator,
  validate,
  tournamentController.respondApplication
);

router.post(
  '/:id/fixtures/generate',
  verifyJWT,
  requireRole(['organizer', 'admin']),
  tournamentIdValidator,
  validate,
  tournamentController.generateTournamentFixtures
);
router.get('/:id/fixtures', tournamentIdValidator, validate, tournamentController.getTournamentFixtures);
router.put('/:id/fixtures/:matchId', verifyJWT, tournamentController.rescheduleFixture);

router.get('/:id/points-table', statsController.getPointsTable);
router.get('/:id/leaderboard', statsController.getTournamentLeaderboard);

module.exports = router;
