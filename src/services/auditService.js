const { Pool } = require('pg');
const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

/**
 * Log an admin action
 * @param {number} userId - User ID who performed the action
 * @param {string} action - Action performed
 * @param {string} details - Additional details about the action
 * @returns {Object} Created audit log entry
 */
async function logAdminAction(userId, action, details = null) {
  try {
    const query = `
      INSERT INTO audit_log (user_id, action, details)
      VALUES ($1, $2, $3)
      RETURNING *
    `;
    const result = await pool.query(query, [userId, action, details]);
    return result.rows[0];
  } catch (error) {
    throw new Error(`Failed to log admin action: ${error.message}`);
  }
}

/**
 * Get audit log entries
 * @param {number} userId - User ID (optional)
 * @param {string} action - Action type (optional)
 * @param {Date} startDate - Start date (optional)
 * @param {Date} endDate - End date (optional)
 * @returns {Array} Audit log entries
 */
async function getAuditLog(userId = null, action = null, startDate = null, endDate = null) {
  try {
    let query = 'SELECT al.*, u.email as user_email FROM audit_log al JOIN users u ON al.user_id = u.id';
    const params = [];
    let paramIndex = 1;

    if (userId || action || startDate || endDate) {
      query += ' WHERE';
      
      if (userId) {
        query += ` al.user_id = $${paramIndex++}`;
        params.push(userId);
      }
      
      if (action) {
        if (params.length > 0) query += ' AND';
        query += ` al.action = $${paramIndex++}`;
        params.push(action);
      }
      
      if (startDate) {
        if (params.length > 0) query += ' AND';
        query += ` al.timestamp >= $${paramIndex++}`;
        params.push(startDate);
      }
      
      if (endDate) {
        if (params.length > 0) query += ' AND';
        query += ` al.timestamp <= $${paramIndex++}`;
        params.push(endDate);
      }
    }

    query += ' ORDER BY al.timestamp DESC LIMIT 100';
    
    const result = await pool.query(query, params);
    return result.rows;
  } catch (error) {
    throw new Error(`Failed to get audit log: ${error.message}`);
  }
}

/**
 * Get audit log for a specific user
 * @param {number} userId - User ID
 * @returns {Array} Audit log entries for the user
 */
async function getUserAuditLog(userId) {
  try {
    const query = `
      SELECT al.*, u.email as user_email 
      FROM audit_log al 
      JOIN users u ON al.user_id = u.id
      WHERE al.user_id = $1
      ORDER BY al.timestamp DESC
      LIMIT 50
    `;
    const result = await pool.query(query, [userId]);
    return result.rows;
  } catch (error) {
    throw new Error(`Failed to get user audit log: ${error.message}`);
  }
}

/**
 * Get system events audit log
 * @returns {Array} System events audit log entries
 */
async function getSystemEventsAuditLog() {
  try {
    const query = `
      SELECT al.*, u.email as user_email 
      FROM audit_log al 
      JOIN users u ON al.user_id = u.id
      WHERE al.action LIKE 'system:%'
      ORDER BY al.timestamp DESC
      LIMIT 100
    `;
    const result = await pool.query(query);
    return result.rows;
  } catch (error) {
    throw new Error(`Failed to get system events audit log: ${error.message}`);
  }
}

module.exports = {
  logAdminAction,
  getAuditLog,
  getUserAuditLog,
  getSystemEventsAuditLog
};
