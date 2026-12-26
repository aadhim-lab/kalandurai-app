const speakeasy = require('speakeasy');
const qrcode = require('qrcode');
const { logger } = require('../utils/logger');
const { withRetry } = require('../utils/retryHandler');

// MFA service adapter
class MFAService {
  constructor() {
    this.isConfigured = true; // TOTP is a built-in feature, no external config needed
  }

  /**
   * Check if MFA service is properly configured
   * @returns {boolean} - Whether service is configured
   */
  isReady() {
    return this.isConfigured;
  }

  /**
   * Generate a new TOTP secret for a user
   * @param {string} username - User's username
   * @returns {Promise<Object>} - Secret and QR code data
   */
  async generateSecret(username) {
    try {
      const secret = speakeasy.generateSecret({
        name: `Kalandurai (${username})`,
        issuer: 'Kalandurai',
        length: 20,
        crypto: require('crypto')
      });

      // Generate QR code for mobile app
      const qrCodeDataUrl = await qrcode.toDataURL(secret.otpauth_url);

      return {
        secret: secret.base32,
        qrCode: qrCodeDataUrl,
        otpauthUrl: secret.otpauth_url
      };
    } catch (error) {
      logger.error('Error generating MFA secret:', error);
      throw new Error('Failed to generate MFA secret');
    }
  }

  /**
   * Verify a TOTP token
   * @param {string} secret - User's secret
   * @param {string} token - Token to verify
   * @param {number} window - Time window for verification (default: 6)
   * @returns {Promise<boolean>} - Whether token is valid
   */
  async verifyToken(secret, token, window = 6) {
    try {
      const verified = speakeasy.totp.verify({
        secret,
        encoding: 'base32',
        token,
        window
      });

      return verified;
    } catch (error) {
      logger.error('Error verifying MFA token:', error);
      throw new Error('Failed to verify MFA token');
    }
  }

  /**
   * Generate backup codes for a user
   * @param {number} count - Number of backup codes to generate (default: 10)
   * @returns {Promise<Array<string>>} - Array of backup codes
   */
  async generateBackupCodes(count = 10) {
    try {
      const codes = [];
      for (let i = 0; i < count; i++) {
        // Generate a random 8-character alphanumeric code
        let code = '';
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        for (let j = 0; j < 8; j++) {
          code += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        codes.push(code);
      }
      return codes;
    } catch (error) {
      logger.error('Error generating backup codes:', error);
      throw new Error('Failed to generate backup codes');
    }
  }

  /**
   * Verify a backup code
   * @param {Array<string>} backupCodes - Array of backup codes
   * @param {string} code - Code to verify
   * @returns {Promise<boolean>} - Whether code is valid and consumed
   */
  async verifyBackupCode(backupCodes, code) {
    try {
      const index = backupCodes.indexOf(code);
      if (index !== -1) {
        // Remove the used code from the array
        backupCodes.splice(index, 1);
        return true;
      }
      return false;
    } catch (error) {
      logger.error('Error verifying backup code:', error);
      throw new Error('Failed to verify backup code');
    }
  }

  /**
   * Generate a time-based one-time password
   * @param {string} secret - User's secret
   * @returns {Promise<string>} - Current TOTP token
   */
  async generateTOTP(secret) {
    try {
      const token = speakeasy.totp.secret({
        secret,
        encoding: 'base32',
        digits: 6,
        step: 30
      });
      return token;
    } catch (error) {
      logger.error('Error generating TOTP:', error);
      throw new Error('Failed to generate TOTP');
    }
  }
}

module.exports = new MFAService();