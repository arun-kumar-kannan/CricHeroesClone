const express = require('express');
const notificationController = require('../controllers/notificationController');
const { verifyJWT } = require('../middlewares/authMiddleware');

const router = express.Router();

router.use(verifyJWT);

router.get('/', notificationController.listNotifications);
router.put('/read-all', notificationController.markAllAsRead);
router.put('/:id/read', notificationController.markAsRead);

module.exports = router;
