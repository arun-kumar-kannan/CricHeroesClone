const express = require('express');
const { body, param } = require('express-validator');
const adminController = require('../controllers/adminController');
const { verifyJWT } = require('../middlewares/authMiddleware');
const { requireRole } = require('../middlewares/roleMiddleware');
const validate = require('../middlewares/validateMiddleware');
const { ROLES } = require('../models/User');

const router = express.Router();

router.use(verifyJWT, requireRole(['admin']));

router.get('/users', adminController.listUsers);
router.put(
  '/users/:id/status',
  [param('id').isMongoId(), body('status').isIn(['active', 'suspended', 'deactivated'])],
  validate,
  adminController.updateUserStatus
);
router.put(
  '/users/:id/role',
  [param('id').isMongoId(), body('role').isIn(ROLES)],
  validate,
  adminController.updateUserRole
);

router.get('/tournaments', adminController.listAllTournaments);
router.delete('/tournaments/:id', param('id').isMongoId(), validate, adminController.forceDeleteTournament);

router.get('/reports', adminController.listReports);
router.put(
  '/reports/:id/resolve',
  [param('id').isMongoId(), body('action').notEmpty()],
  validate,
  adminController.resolveReport
);

router.get('/analytics/overview', adminController.getAnalyticsOverview);
router.get('/analytics/tournaments', adminController.getTournamentAnalytics);
router.get('/analytics/export', adminController.exportAnalytics);

module.exports = router;
