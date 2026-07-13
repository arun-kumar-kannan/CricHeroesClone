const express = require('express');

const router = express.Router();

router.use('/auth', require('./authRoutes'));
router.use('/players', require('./playerRoutes'));
router.use('/teams', require('./teamRoutes'));
router.use('/tournaments', require('./tournamentRoutes'));
router.use('/matches', require('./matchRoutes'));
router.use('/search', require('./searchRoutes'));
router.use('/notifications', require('./notificationRoutes'));
router.use('/admin', require('./adminRoutes'));
router.use('/settings', require('./settingsRoutes'));
router.use('/dashboard', require('./dashboardRoutes'));
router.use('/leaderboard', require('./leaderboardRoutes'));

router.get('/health', (req, res) => res.status(200).json({ success: true, status: 'ok' }));

module.exports = router;
