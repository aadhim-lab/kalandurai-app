#!/usr/bin/env node
const { getAllUsers, getUserById, updateUserRole, deactivateUser, activateUser, getAllMeetings, getMeetingDetails, getUsageReport, getMeetingPolicies, updateMeetingPolicy } = require('../services/adminService');
const { authenticate, authorize } = require('../middleware/authMiddleware');
const { validateAdminUserUpdate, validateAuditLogQuery } = require('../middleware/validationMiddleware');

/**
 * Get all users (admin only)
 * @param {Object} req - HTTP request object
 * @param {Object} res - HTTP response object
 */
const getAllUsersHandler = async (req, res) => {
  try {
    const users = await getAllUsers();
    res.json(users);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

/**
 * Get user by ID (admin only)
 * @param {Object} req - HTTP request object
 * @param {Object} res - HTTP response object
 */
const getUserByIdHandler = async (req, res) => {
  try {
    const user = await getUserById(req.params.id);
    res.json(user);
  } catch (error) {
    res.status(404).json({ error: error.message });
  }
};

/**
 * Update user role (admin only)
 * @param {Object} req - HTTP request object
 * @param {Object} res - HTTP response object
 */
const updateUserRoleHandler = async (req, res) => {
  try {
    const updatedUser = await updateUserRole(req.params.userId, req.body.role_id);
    res.json(updatedUser);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

/**
 * Deactivate user (admin only)
 * @param {Object} req - HTTP request object
 * @param {Object} res - HTTP response object
 */
const deactivateUserHandler = async (req, res) => {
  try {
    const updatedUser = await deactivateUser(req.params.userId);
    res.json(updatedUser);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

/**
 * Activate user (admin only)
 * @param {Object} req - HTTP request object
 * @param {Object} res - HTTP response object
 */
const activateUserHandler = async (req, res) => {
  try {
    const updatedUser = await activateUser(req.params.userId);
    res.json(updatedUser);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

/**
 * Get all meetings (admin only)
 * @param {Object} req - HTTP request object
 * @param {Object} res - HTTP response object
 */
const getAllMeetingsHandler = async (req, res) => {
  try {
    const meetings = await getAllMeetings();
    res.json(meetings);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

/**
 * Get meeting details (admin only)
 * @param {Object} req - HTTP request object
 * @param {Object} res - HTTP response object
 */
const getMeetingDetailsHandler = async (req, res) => {
  try {
    const meeting = await getMeetingDetails(req.params.id);
    res.json(meeting);
  } catch (error) {
    res.status(404).json({ error: error.message });
  }
};

/**
 * Get usage report (admin only)
 * @param {Object} req - HTTP request object
 * @param {Object} res - HTTP response object
 */
const getUsageReportHandler = async (req, res) => {
  try {
    const { start_date, end_date } = req.query;
    const report = await getUsageReport(new Date(start_date), new Date(end_date));
    res.json(report);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

/**
 * Get meeting policies (admin only)
 * @param {Object} req - HTTP request object
 * @param {Object} res - HTTP response object
 */
const getMeetingPoliciesHandler = async (req, res) => {
  try {
    const policies = await getMeetingPolicies();
    res.json(policies);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

/**
 * Update meeting policy (admin only)
 * @param {Object} req - HTTP request object
 * @param {Object} res - HTTP response object
 */
const updateMeetingPolicyHandler = async (req, res) => {
  try {
    const updatedPolicy = await updateMeetingPolicy(req.params.name, req.body.value);
    res.json(updatedPolicy);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

module.exports = {
  getAllUsersHandler,
  getUserByIdHandler,
  updateUserRoleHandler,
  deactivateUserHandler,
  activateUserHandler,
  getAllMeetingsHandler,
  getMeetingDetailsHandler,
  getUsageReportHandler,
  getMeetingPoliciesHandler,
  updateMeetingPolicyHandler
};