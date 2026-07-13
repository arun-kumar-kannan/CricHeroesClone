const express = require('express');
const settingsController = require('../controllers/settingsController');
const { verifyJWT } = require('../middlewares/authMiddleware');
const validate = require('../middlewares/validateMiddleware');
const {
  updateProfileValidator,
  changePasswordValidator,
  notificationPrefsValidator,
  deactivateValidator,
} = require('../validators/settingsValidators');

const router = express.Router();

router.use(verifyJWT);

router.put('/profile', updateProfileValidator, validate, settingsController.updateProfile);
router.put('/password', changePasswordValidator, validate, settingsController.changePassword);
router.put(
  '/notifications',
  notificationPrefsValidator,
  validate,
  settingsController.updateNotificationPrefs
);
router.delete('/deactivate', deactivateValidator, validate, settingsController.deactivateAccount);

module.exports = router;
