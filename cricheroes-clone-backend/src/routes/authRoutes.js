const express = require('express');
const authController = require('../controllers/authController');
const { verifyJWT } = require('../middlewares/authMiddleware');
const validate = require('../middlewares/validateMiddleware');
const { authLimiter } = require('../middlewares/rateLimiters');
const {
  registerValidator,
  loginValidator,
  forgotPasswordValidator,
  resetPasswordValidator,
} = require('../validators/authValidators');

const router = express.Router();

router.post('/register', registerValidator, validate, authController.register);
router.post('/login', authLimiter, loginValidator, validate, authController.login);
router.post('/logout', verifyJWT, authController.logout);
router.post('/refresh', authController.refresh);
router.post(
  '/forgot-password',
  authLimiter,
  forgotPasswordValidator,
  validate,
  authController.forgotPassword
);
router.post('/reset-password', resetPasswordValidator, validate, authController.resetPassword);
router.get('/verify-email/:token', authController.verifyEmail);
router.get('/me', verifyJWT, authController.me);

module.exports = router;
