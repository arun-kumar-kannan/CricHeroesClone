const express = require('express');
const statsController = require('../controllers/statsController');

const router = express.Router();

// GET /api/leaderboard/global?type=
router.get('/global', statsController.getGlobalLeaderboard);

module.exports = router;
