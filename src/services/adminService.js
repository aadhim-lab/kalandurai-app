const { Pool } = require('pg');
const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

/**
 * Get all users
 * @returns {Array} List of users
 */
async function getAllUsers() {
  try {
    const query = `
      SELECT u.id, u.email, u.first_name, u.last_name, r.name as role_name, u.is_active, u.created_at
      FROM users u
      JOIN roles r ON u.role_id = r.id
      ORDER BY u.created_at DESC
    `;
    const result = await pool.query(query);
    return result.rows;
  } catch (error) {
    throw new Error(`Failed to get all users: ${error.message}`);
  }
}

/**
 * Get user by ID
 * @param {number} id - User ID
 * @returns {Object} User details
 */
async function getUserById(id) {
  try {
    const query = `
      SELECT u.id, u.email, u.first_name, u.last_name, r.name as role_name, u.is_active, u.created_at
      FROM users u
      JOIN roles r ON u.role_id = r.id
      WHERE u.id = $1
    `;
    const result = await pool.query(query, [id]);
    return result.rows[0];
  } catch (error) {
    throw new Error(`Failed to get user by ID: ${error.message}`);
  }
}

/**
 * Update user role
 * @param {number} userId - User ID
 * @param {number} roleId - Role ID
 * @returns {Object} Updated user
 */
async function updateUserRole(userId, roleId) {
  try {
    const query = `
      UPDATE users 
      SET role_id = $2 
      WHERE id = $1 
      RETURNING *
    `;
    const result = await pool.query(query, [userId, roleId]);
    return result.rows[0];
  } catch (error) {
    throw new Error(`Failed to update user role: ${error.message}`);
  }
}

/**
 * Deactivate user
 * @param {number} userId - User ID
 * @returns {Object} Updated user
 */
async function deactivateUser(userId) {
  try {
    const query = `
      UPDATE users 
      SET is_active = FALSE 
      WHERE id = $1 
      RETURNING *
    `;
    const result = await pool.query(query, [userId]);
    return result.rows[0];
  } catch (error) {
    throw new Error(`Failed to deactivate user: ${error.message}`);
  }
}

/**
 * Activate user
 * @param {number} userId - User ID
 * @returns {Object} Updated user
 */
async function activateUser(userId) {
  try {
    const query = `
      UPDATE users 
      SET is_active = TRUE 
      WHERE id = $1 
      RETURNING *
    `;
    const result = await pool.query(query, [userId]);
    return result.rows[0];
  } catch (error) {
    throw new Error(`Failed to activate user: ${error.message}`);
  }
}

/**
 * Get all meetings for admin view
 * @returns {Array} List of meetings with details
 */
async function getAllMeetings() {
  try {
    const query = `
      SELECT m.id, m.title, m.meeting_id, u.first_name as host_first_name, u.last_name as host_last_name,
             m.scheduled_start, m.scheduled_end, m.actual_start, m.actual_end,
             CASE WHEN m.actual_start IS NOT NULL AND m.actual_end IS NULL THEN 'live'
                  WHEN m.actual_end IS NOT NULL THEN 'completed'
                  ELSE 'scheduled' END as status
      FROM meetings m
      JOIN users u ON m.host_id = u.id
      ORDER BY m.scheduled_start DESC
    `;
    const result = await pool.query(query);
    return result.rows;
  } catch (error) {
    throw new Error(`Failed to get all meetings: ${error.message}`);
  }
}

/**
 * Get meeting by ID with details
 * @param {number} id - Meeting ID
 * @returns {Object} Meeting details
 */
async function getMeetingDetails(id) {
  try {
    const query = `
      SELECT m.*, u.first_name as host_first_name, u.last_name as host_last_name,
             (SELECT COUNT(*) FROM participants WHERE meeting_id = m.id) as participant_count
      FROM meetings m
      JOIN users u ON m.host_id = u.id
      WHERE m.id = $1
    `;
    const result = await pool.query(query, [id]);
    return result.rows[0];
  } catch (error) {
    throw new Error(`Failed to get meeting details: ${error.message}`);
  }
}

/**
 * Get meeting usage report
 * @param {Date} startDate - Start date
 * @param {Date} endDate - End date
 * @returns {Array} Usage statistics
 */
async function getUsageReport(startDate, endDate) {
  try {
    const query = `
      SELECT 
        m.title,
        u.first_name as host_first_name,
        u.last_name as host_last_name,
        m.scheduled_start,
        m.actual_start,
        m.actual_end,
        EXTRACT(EPOCH FROM (m.actual_end - m.actual_start)) / 60 as duration_minutes,
        (SELECT COUNT(*) FROM participants WHERE meeting_id = m.id) as participant_count
      FROM meetings m
      JOIN users u ON m.host_id = u.id
      WHERE m.actual_start >= $1 AND m.actual_start <= $2
      ORDER BY m.actual_start DESC
    `;
    const result = await pool.query(query, [startDate, endDate]);
    return result.rows;
  } catch (error) {
    throw new Error(`Failed to get usage report: ${error.message}`);
  }
}

/**
 * Get meeting policies
 * @returns {Array} Meeting policies
 */
async function getMeetingPolicies() {
  try {
    const query = 'SELECT * FROM meeting_policies';
    const result = await pool.query(query);
    return result.rows;
  } catch (error) {
    throw new Error(`Failed to get meeting policies: ${error.message}`);
  }
}

/**
 * Update meeting policy
 * @param {string} name - Policy name
 * @param {boolean} value - Policy value
 * @returns {Object} Updated policy
 */
async function updateMeetingPolicy(name, value) {
  try {
    const query = `
      UPDATE meeting_policies 
      SET default_value = $2 
      WHERE name = $1 
      RETURNING *
    `;
    const result = await pool.query(query, [name, value]);
    return result.rows[0];
  } catch (error) {
    throw new Error(`Failed to update meeting policy: ${error.message}`);
  }
}

module.exports = {
  getAllUsers,
  getUserById,
  updateUserRole,
  deactivateUser,
  activateUser,
  getAllMeetings,
  getMeetingDetails,
  getUsageReport,
  getMeetingPolicies,
  updateMeetingPolicy
};