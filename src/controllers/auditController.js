const { getAuditLog, getUserAuditLog, getSystemEventsAuditLog } = require('../services/auditService');
const { authenticate, authorize } = require('../middleware/authMiddleware');

/**
 * Get audit log entries (admin only)
 * @param {Object} req - HTTP request object
 * @param {Object} res - HTTP response object
 */
const getAuditLogEntries = async (req, res) => {
  try {
    const { user_id, action, start_date, end_date } = req.query;
    
    const auditLog = await getAuditLog(
      user_id ? parseInt(user_id) : null,
      action || null,
      start_date ? new Date(start_date) : null,
      end_date ? new Date(end_date) : null
    );
    
    res.json(auditLog);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

/**
 * Get user-specific audit log (admin only)
 * @param {Object} req - HTTP request object
 * @param {Object} res - HTTP response object
 */
const getUserAuditLogEntries = async (req, res) => {
  try {
    const auditLog = await getUserAuditLog(req.params.userId);
    res.json(auditLog);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

/**
 * Get system events audit log (admin only)
 * @param {Object} req - HTTP request object
 * @param {Object} res - HTTP response object
 */
const getSystemEventsAuditLogEntries = async (req, res) => {
  try {
    const auditLog = await getSystemEventsAuditLog();
    res.json(auditLog);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

module.exports = {
  getAuditLogEntries,
  getUserAuditLogEntries,
  getSystemEventsAuditLogEntries
};