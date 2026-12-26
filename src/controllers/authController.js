#!/usr/bin/env node
const { registerUser, loginUser, setupMFA, verifyMFA, resetPassword } = require('../services/authService');
const { validateUser, validateJoinMeeting } = require('../middleware/validationMiddleware');

/**
 * Register a new user
 * @param {Object} req - HTTP request object
 * @param {Object} res - HTTP response object
 */
const register = async (req, res) => {
  try {
    const user = await registerUser(req.body);
    res.status(201).json({ message: 'User registered successfully', user });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

/**
 * User login
 * @param {Object} req - HTTP request object
 * @param {Object} res - HTTP response object
 */
const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const tokens = await loginUser(email, password);
    res.json(tokens);
  } catch (error) {
    res.status(401).json({ error: error.message });
  }
};

/**
 * Setup MFA for user
 * @param {Object} req - HTTP request object
 * @param {Object} res - HTTP response object
 */
const setupMFA = async (req, res) => {
  try {
    const { userId } = req.user;
    const mfaData = await setupMFA(userId);
    res.json(mfaData);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

/**
 * Verify MFA token
 * @param {Object} req - HTTP request object
 * @param {Object} res - HTTP response object
 */
const verifyMFA = async (req, res) => {
  try {
    const { userId } = req.user;
    const { token } = req.body;
    const verified = await verifyMFA(userId, token);
    res.json({ verified });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

/**
 * Reset user password
 * @param {Object} req - HTTP request object
 * @param {Object} res - HTTP response object
 */
const resetPassword = async (req, res) => {
  try {
    const { email } = req.body;
    await resetPassword(email);
    res.json({ message: 'Password reset instructions sent' });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

module.exports = {
  register,
  login,
  setupMFA,
  verifyMFA,
  resetPassword
};
