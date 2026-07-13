const express = require('express');
const dashboardController = require('../controllers/dashboardController');
const { verifyJWT } = require('../middlewares/authMiddleware');
const { requireRole } = require('../middlewares/roleMiddleware');

const router = express.Router();

router.use(verifyJWT);

router.get('/player', requireRole(['player', 'admin']), dashboardController.getPlayerDashboard);
router.get('/team', requireRole(['teamManager', 'admin']), dashboardController.getTeamDashboard);
router.get('/organizer', requireRole(['organizer', 'admin']), dashboardController.getOrganizerDashboard);
router.get('/scorer', requireRole(['scorer', 'admin']), dashboardController.getScorerDashboard);
router.get('/admin', requireRole(['admin']), dashboardController.getAdminDashboard);

module.exports = router;
