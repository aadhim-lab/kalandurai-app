const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const speakeasy = require('speakeasy');
const { Pool } = require('pg');
const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

/**
 * Register a new user
 * @param {string} email - User email
 * @param {string} password - User password
 * @param {string} firstName - First name
 * @param {string} lastName - Last name
 * @returns {Object} Created user
 */
async function registerUser(email, password, firstName, lastName) {
  try {
    // Check if user already exists
    const existingUser = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existingUser.rows.length > 0) {
      throw new Error('User already exists');
    }

    // Hash password
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Create user
    const query = `
      INSERT INTO users (email, password_hash, first_name, last_name, role_id)
      VALUES ($1, $2, $3, $4, 2)
      RETURNING id, email, first_name, last_name, created_at
    `;
    const result = await pool.query(query, [email, hashedPassword, firstName, lastName]);
    
    return result.rows[0];
  } catch (error) {
    throw new Error(`Registration failed: ${error.message}`);
  }
}

/**
 * Authenticate user
 * @param {string} email - User email
 * @param {string} password - User password
 * @returns {Object} Authenticated user with token
 */
async function authenticateUser(email, password) {
  try {
    // Get user by email
    const query = 'SELECT id, email, first_name, last_name, password_hash, is_active, mfa_secret FROM users WHERE email = $1';
    const result = await pool.query(query, [email]);
    
    if (result.rows.length === 0) {
      throw new Error('Invalid credentials');
    }

    const user = result.rows[0];
    
    // Check if user is active
    if (!user.is_active) {
      throw new Error('User account is deactivated');
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      throw new Error('Invalid credentials');
    }

    // Generate JWT token
    const token = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET || 'default_secret_key',
      { expiresIn: '24h' }
    );

    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name
      },
      token
    };
  } catch (error) {
    throw new Error(`Authentication failed: ${error.message}`);
  }
}

/**
 * Verify MFA code
 * @param {number} userId - User ID
 * @param {string} code - MFA code
 * @returns {boolean} Verification result
 */
async function verifyMfaCode(userId, code) {
  try {
    // Get user's MFA secret from database
    const query = 'SELECT mfa_secret FROM users WHERE id = $1';
    const result = await pool.query(query, [userId]);
    
    if (result.rows.length === 0) {
      throw new Error('User not found');
    }
    
    const user = result.rows[0];
    
    if (!user.mfa_secret) {
      throw new Error('MFA not enabled for this user');
    }
    
    // Verify the code using speakeasy TOTP
    const verified = speakeasy.totp.verify({
      secret: user.mfa_secret,
      encoding: 'base32',
      token: code,
      window: 2 // Allow for 2 time steps before/after
    });
    
    return verified;
  } catch (error) {
    throw new Error(`MFA verification failed: ${error.message}`);
  }
}

/**
 * Generate MFA secret for user
 * @param {number} userId - User ID
 * @returns {Object} MFA secret and recovery codes
 */
async function generateMfaSecret(userId) {
  try {
    // Generate a TOTP secret using speakeasy
    const secret = speakeasy.generateSecret({
      name: 'Kalandurai',
      issuer: 'Kalandurai v2',
      length: 20
    });
    
    // Store the secret in database (in real implementation, this would be encrypted)
    const query = 'UPDATE users SET mfa_secret = $1 WHERE id = $2';
    await pool.query(query, [secret.base32, userId]);
    
    return {
      secret: secret.base32,
      qrCode: secret.otpauth_url,
      recoveryCodes: [] // Recovery codes are generated when MFA is enabled
    };
  } catch (error) {
    throw new Error(`MFA secret generation failed: ${error.message}`);
  }
}

/**
 * Enable MFA for user
 * @param {number} userId - User ID
 * @param {string} code - MFA code to verify
 * @returns {boolean} Success status
 */
async function enableMfa(userId, code) {
  try {
    // Verify the code first
    const isValid = await verifyMfaCode(userId, code);
    if (!isValid) {
      throw new Error('Invalid MFA code');
    }
    
    // Generate recovery codes
    let recoveryCodes = [];
    if (process.env.RECOVERY_CODE_SERVICE_URL) {
      try {
        const axios = require('axios');
        const response = await axios.post(`${process.env.RECOVERY_CODE_SERVICE_URL}/generate`, {
          userId: userId,
          count: 10
        });
        recoveryCodes = response.data.codes || [];
      } catch (error) {
        console.error('Failed to generate recovery codes from service:', error.message);
        // Fallback to generating codes locally if service is not available
        recoveryCodes = Array.from({ length: 10 }, () => 
          Math.random().toString(36).substring(2, 10).toUpperCase()
        );
      }
    } else {
      console.warn('Recovery code service not configured. Generating local recovery codes.');
      // Generate local recovery codes
      recoveryCodes = Array.from({ length: 10 }, () => 
        Math.random().toString(36).substring(2, 10).toUpperCase()
      );
    }
    
    // Store the recovery codes in database (in a real implementation, this would be encrypted)
    const recoveryCodesQuery = 'UPDATE users SET mfa_recovery_codes = $1 WHERE id = $2';
    await pool.query(recoveryCodesQuery, [JSON.stringify(recoveryCodes), userId]);
    
    // Enable MFA in database
    const enableQuery = 'UPDATE users SET mfa_enabled = TRUE WHERE id = $1';
    await pool.query(enableQuery, [userId]);
    
    return {
      success: true,
      recoveryCodes
    };
  } catch (error) {
    throw new Error(`Failed to enable MFA: ${error.message}`);
  }
}

/**
 * Disable MFA for user
 * @param {number} userId - User ID
 * @returns {boolean} Success status
 */
async function disableMfa(userId) {
  try {
    const query = 'UPDATE users SET mfa_enabled = FALSE, mfa_secret = NULL, mfa_recovery_codes = NULL WHERE id = $1';
    await pool.query(query, [userId]);
    
    return true;
  } catch (error) {
    throw new Error(`Failed to disable MFA: ${error.message}`);
  }
}

module.exports = {
  registerUser,
  authenticateUser,
  verifyMfaCode,
  generateMfaSecret,
  enableMfa,
  disableMfa
};
