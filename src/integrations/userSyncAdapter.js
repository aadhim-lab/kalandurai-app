const { getPool } = require('../config/db');
const { logger } = require('../utils/logger');
const { withRetry } = require('../utils/retryHandler');
const { withTimeout } = require('../utils/timeoutHandler');

/**
 * User data synchronization adapter
 */
class UserSyncAdapter {
  constructor() {
    this.isConfigured = true;
    this.syncEnabled = process.env.USER_SYNC_ENABLED === 'true';
    this.externalUrl = process.env.USER_SYNC_EXTERNAL_URL;
    this.apiKey = process.env.USER_SYNC_API_KEY;
  }

  /**
   * Check if user sync service is properly configured
   * @returns {boolean} - Whether service is configured
   */
  isReady() {
    return this.isConfigured && this.syncEnabled && this.externalUrl && this.apiKey;
  }

  /**
   * Process user record for synchronization
   * @param {Object} userRecord - User record to sync
   * @returns {Promise<Object>} - Sync result
   */
  async processUser(userRecord) {
    if (!this.syncEnabled) {
      logger.info('User sync is disabled');
      return { success: true, skipped: true };
    }

    if (!this.isReady()) {
      logger.warn('User sync service not configured properly', { 
        configured: this.isConfigured,
        enabled: this.syncEnabled,
        url: this.externalUrl,
        apiKey: !!this.apiKey
      });
      return { success: false, error: 'User sync service not configured' };
    }

    try {
      // Real implementation sending to external system
      logger.info('Processing user record for sync', { 
        id: userRecord.id,
        email: userRecord.email,
        name: userRecord.name
      });

      const result = await withTimeout(
        withRetry(async () => {
          const response = await fetch(`${this.externalUrl}/users`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${this.apiKey}`
            },
            body: JSON.stringify({
              id: userRecord.id,
              email: userRecord.email,
              name: userRecord.name,
              created_at: userRecord.created_at
            })
          });
          
          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }
          
          return await response.json();
        }, 3), // Retry up to 3 times
        5000 // 5 second timeout
      );

      logger.info('User record synced successfully', { 
        id: userRecord.id,
        result
      });

      return { success: true, ...result };
    } catch (error) {
      logger.error('Failed to sync user record', { 
        error: error.message,
        recordId: userRecord.id
      });
      throw error;
    }
  }

  /**
   * Get user sync status
   * @returns {Object} - Sync status information
   */
  getStatus() {
    return {
      configured: this.isConfigured,
      enabled: this.syncEnabled,
      ready: this.isReady(),
      timestamp: new Date().toISOString()
    };
  }
}

module.exports = new UserSyncAdapter();