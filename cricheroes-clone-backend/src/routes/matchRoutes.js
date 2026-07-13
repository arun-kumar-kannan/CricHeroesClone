const express = require('express');
const matchController = require('../controllers/matchController');
const scoringController = require('../controllers/scoringController');
const scorecardController = require('../controllers/scorecardController');
const { verifyJWT } = require('../middlewares/authMiddleware');
const { requireRole } = require('../middlewares/roleMiddleware');
const validate = require('../middlewares/validateMiddleware');
const {
  matchIdValidator,
  createMatchValidator,
  tossValidator,
  squadValidator,
  resultValidator,
  batsmenValidator,
  bowlerValidator,
  deliveryValidator,
} = require('../validators/matchValidators');

const router = express.Router();

router.post(
  '/',
  verifyJWT,
  requireRole(['organizer', 'admin']),
  createMatchValidator,
  validate,
  matchController.createMatch
);
router.get('/', matchController.listMatches);
router.get('/:id', matchIdValidator, validate, matchController.getMatch);
router.put('/:id', verifyJWT, matchIdValidator, validate, matchController.updateMatch);

router.put('/:id/toss', verifyJWT, tossValidator, validate, matchController.setToss);
router.put('/:id/squad', verifyJWT, squadValidator, validate, matchController.setSquad);
router.put('/:id/start', verifyJWT, matchIdValidator, validate, matchController.startMatch);
router.put('/:id/result', verifyJWT, resultValidator, validate, matchController.setResult);

// --- Live scoring (SRS 8.6) ---
router.put('/:id/batsmen', verifyJWT, batsmenValidator, validate, scoringController.setBatsmen);
router.put('/:id/bowler', verifyJWT, bowlerValidator, validate, scoringController.setBowler);
router.post('/:id/deliveries', verifyJWT, deliveryValidator, validate, scoringController.recordDelivery);
router.delete('/:id/deliveries/last', verifyJWT, matchIdValidator, validate, scoringController.undoLastDelivery);
router.get('/:id/live', matchIdValidator, validate, scoringController.getLiveState);

// --- Scorecards (SRS 8.7, read-only) ---
router.get('/:id/scorecard', matchIdValidator, validate, scorecardController.getFullScorecard);
router.get('/:id/scorecard/batting', matchIdValidator, validate, scorecardController.getBattingCard);
router.get('/:id/scorecard/bowling', matchIdValidator, validate, scorecardController.getBowlingCard);
router.get('/:id/scorecard/graph', matchIdValidator, validate, scorecardController.getGraphData);

module.exports = router;
