const { Pool } = require('pg');
const bcrypt = require('bcrypt');
const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'kalandurai',
  password: process.env.DB_PASSWORD || 'password',
  port: process.env.DB_PORT || 5432,
});

/**
 * Create a new user
 * @param {Object} userData - User data including email, password, first_name, last_name, role_id
 * @returns {Promise<Object>} Created user object
 */
async function createUser(userData) {
  const { email, password, first_name, last_name, role_id } = userData;
  
  // Hash the password
  const saltRounds = 10;
  const hashedPassword = await bcrypt.hash(password, saltRounds);
  
  const query = `
    INSERT INTO users (email, password_hash, first_name, last_name, role_id)
    VALUES ($1, $2, $3, $4, $5)
    RETURNING id, email, first_name, last_name, role_id, is_active, created_at
  `;
  
  const values = [email, hashedPassword, first_name, last_name, role_id];
  
  try {
    const result = await pool.query(query, values);
    return result.rows[0];
  } catch (error) {
    throw new Error(`Error creating user: ${error.message}`);
  }
}

/**
 * Find a user by email
 * @param {string} email - User's email address
 * @returns {Promise<Object>} User object if found, null otherwise
 */
async function findUserByEmail(email) {
  const query = `
    SELECT id, email, password_hash, first_name, last_name, role_id, is_active, mfa_enabled, created_at, updated_at
    FROM users
    WHERE email = $1
  `;
  
  try {
    const result = await pool.query(query, [email]);
    return result.rows[0] || null;
  } catch (error) {
    throw new Error(`Error finding user by email: ${error.message}`);
  }
}

/**
 * Find a user by ID
 * @param {number} id - User's ID
 * @returns {Promise<Object>} User object if found, null otherwise
 */
async function findUserById(id) {
  const query = `
    SELECT id, email, first_name, last_name, role_id, is_active, mfa_enabled, created_at, updated_at
    FROM users
    WHERE id = $1
  `;
  
  try {
    const result = await pool.query(query, [id]);
    return result.rows[0] || null;
  } catch (error) {
    throw new Error(`Error finding user by ID: ${error.message}`);
  }
}

/**
 * Update a user's MFA status
 * @param {number} userId - User's ID
 * @param {boolean} mfaEnabled - Whether MFA is enabled
 * @returns {Promise<Object>} Updated user object
 */
async function updateMFAStatus(userId, mfaEnabled) {
  const query = `
    UPDATE users
    SET mfa_enabled = $1, updated_at = CURRENT_TIMESTAMP
    WHERE id = $2
    RETURNING id, email, mfa_enabled, updated_at
  `;
  
  try {
    const result = await pool.query(query, [mfaEnabled, userId]);
    return result.rows[0] || null;
  } catch (error) {
    throw new Error(`Error updating MFA status: ${error.message}`);
  }
}

/**
 * Update user's GDPR compliance fields
 * @param {number} userId - User's ID
 * @param {Object} gdprData - GDPR compliance data
 * @returns {Promise<Object>} Updated user object
 */
async function updateGDPRFields(userId, gdprData) {
  const { gdpr_consent, data_export_requested, data_deletion_requested, data_deletion_completed } = gdprData;
  
  let query = `
    UPDATE users
    SET 
      gdpr_consent = $1,
      data_export_requested = $2,
      data_deletion_requested = $3,
      data_deletion_completed = $4,
      updated_at = CURRENT_TIMESTAMP
  `;
  
  const values = [gdpr_consent, data_export_requested, data_deletion_requested, data_deletion_completed];
  
  // Add gdpr_consent_date if consent is given
  if (gdpr_consent) {
    query += `, gdpr_consent_date = CURRENT_TIMESTAMP`;
  }
  
  query += ` WHERE id = $5 RETURNING id, email, gdpr_consent, data_export_requested, data_deletion_requested, data_deletion_completed, updated_at`;
  values.push(userId);
  
  try {
    const result = await pool.query(query, values);
    return result.rows[0] || null;
  } catch (error) {
    throw new Error(`Error updating GDPR fields: ${error.message}`);
  }
}

/**
 * Get user's role name
 * @param {number} userId - User's ID
 * @returns {Promise<string>} Role name
 */
async function getUserRoleName(userId) {
  const query = `
    SELECT r.name as role_name
    FROM users u
    JOIN roles r ON u.role_id = r.id
    WHERE u.id = $1
  `;
  
  try {
    const result = await pool.query(query, [userId]);
    return result.rows[0]?.role_name || null;
  } catch (error) {
    throw new Error(`Error getting user role name: ${error.message}`);
  }
}

/**
 * Get all users with their roles
 * @returns {Promise<Array>} Array of users with role names
 */
async function getAllUsers() {
  const query = `
    SELECT u.id, u.email, u.first_name, u.last_name, u.is_active, r.name as role_name
    FROM users u
    JOIN roles r ON u.role_id = r.id
    ORDER BY u.created_at DESC
  `;
  
  try {
    const result = await pool.query(query);
    return result.rows;
  } catch (error) {
    throw new Error(`Error getting all users: ${error.message}`);
  }
}

/**
 * Update user's active status
 * @param {number} userId - User's ID
 * @param {boolean} isActive - Whether user is active
 * @returns {Promise<Object>} Updated user object
 */
async function updateUserActiveStatus(userId, isActive) {
  const query = `
    UPDATE users
    SET is_active = $1, updated_at = CURRENT_TIMESTAMP
    WHERE id = $2
    RETURNING id, email, is_active, updated_at
  `;
  
  try {
    const result = await pool.query(query, [isActive, userId]);
    return result.rows[0] || null;
  } catch (error) {
    throw new Error(`Error updating user active status: ${error.message}`);
  }
}

/**
 * Delete a user (soft delete)
 * @param {number} userId - User's ID
 * @returns {Promise<Object>} Deleted user object
 */
async function deleteUser(userId) {
  const query = `
    UPDATE users
    SET is_active = FALSE, updated_at = CURRENT_TIMESTAMP
    WHERE id = $1
    RETURNING id, email, is_active, updated_at
  `;
  
  try {
    const result = await pool.query(query, [userId]);
    return result.rows[0] || null;
  } catch (error) {
    throw new Error(`Error deleting user: ${error.message}`);
  }
}

module.exports = {
  createUser,
  findUserByEmail,
  findUserById,
  updateMFAStatus,
  updateGDPRFields,
  getUserRoleName,
  getAllUsers,
  updateUserActiveStatus,
  deleteUser
};