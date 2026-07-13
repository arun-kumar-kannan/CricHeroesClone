const express = require('express');
const playerController = require('../controllers/playerController');
const statsController = require('../controllers/statsController');
const { verifyJWT } = require('../middlewares/authMiddleware');
const validate = require('../middlewares/validateMiddleware');
const { uploadPlayerPhoto } = require('../middlewares/uploadMiddleware');
const {
  updatePlayerValidator,
  searchPlayerValidator,
  playerIdValidator,
} = require('../validators/playerValidators');

const router = express.Router();

// Search must be declared before the ':id' routes to avoid 'search' being parsed as an id.
router.get('/search', verifyJWT, searchPlayerValidator, validate, playerController.searchPlayers);

router.get('/:id', playerIdValidator, validate, playerController.getPlayer);
router.put('/:id', verifyJWT, updatePlayerValidator, validate, playerController.updatePlayer);
router.post('/:id/photo', verifyJWT, uploadPlayerPhoto, playerController.uploadPlayerPhoto);

router.get('/:id/stats', playerIdValidator, validate, playerController.getPlayerStats);
router.get('/:id/stats/career', playerIdValidator, validate, statsController.getPlayerCareerStats);
router.get('/:id/stats/tournament/:tournamentId', statsController.getPlayerTournamentStats);
router.get('/:id/stats/form', playerIdValidator, validate, statsController.getPlayerForm);

router.get('/:id/matches', playerIdValidator, validate, playerController.getPlayerMatches);

module.exports = router;
