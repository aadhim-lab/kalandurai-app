const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/authMiddleware');
const { validateSignup, validateLogin, validateMfaSetup, validatePasswordReset } = require('../middleware/validationMiddleware');
const { signup, login, setupMfa, verifyMfa, resetPassword, logout } = require('../controllers/authController');

// Public routes
router.post('/signup', validateSignup, signup);
router.post('/login', validateLogin, login);
router.post('/mfa/setup', authenticate, validateMfaSetup, setupMfa);
router.post('/mfa/verify', authenticate, verifyMfa);
router.post('/password/reset', validatePasswordReset, resetPassword);

// Protected routes
router.post('/logout', authenticate, logout);

module.exports = router;