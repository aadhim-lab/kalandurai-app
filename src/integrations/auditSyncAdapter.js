const { getPool } = require('../config/db');
const { logger } = require('../utils/logger');
const { withRetry } = require('../utils/retryHandler');
const { withTimeout } = require('../utils/timeoutHandler');

/**
 * Audit log synchronization adapter
 */
class AuditSyncAdapter {
  constructor() {
    this.isConfigured = true;
    this.syncEnabled = process.env.AUDIT_SYNC_ENABLED === 'true';
    this.externalUrl = process.env.AUDIT_SYNC_EXTERNAL_URL || null;
    this.apiKey = process.env.AUDIT_SYNC_API_KEY || null;
  }

  /**
   * Check if audit sync service is properly configured
   * @returns {boolean} - Whether service is configured
   */
  isReady() {
    return this.isConfigured && this.syncEnabled && this.externalUrl && this.apiKey;
  }

  /**
   * Process audit log entry for synchronization
   * @param {Object} auditLogEntry - Audit log entry to sync
   * @returns {Promise<Object>} - Sync result
   */
  async processAuditLog(auditLogEntry) {
    if (!this.syncEnabled) {
      logger.info('Audit sync is disabled');
      return { success: true, skipped: true };
    }

    if (!this.isReady()) {
      logger.warn('Audit sync service not properly configured', {
        configured: this.isConfigured,
        enabled: this.syncEnabled,
        externalUrl: this.externalUrl,
        apiKey: this.apiKey
      });
      return { success: false, error: 'Audit sync service not configured' };
    }

    try {
      // Make actual HTTP call to external system
      const result = await withTimeout(
        withRetry(async () => {
          const response = await fetch(this.externalUrl, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${this.apiKey}`
            },
            body: JSON.stringify({
              id: auditLogEntry.id,
              action: auditLogEntry.action,
              user_id: auditLogEntry.user_id,
              details: auditLogEntry.details,
              timestamp: auditLogEntry.timestamp
            })
          });

          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }

          return await response.json();
        }, 3), // Retry up to 3 times
        5000 // 5 second timeout
      );

      logger.info('Audit log entry synced successfully', { 
        id: auditLogEntry.id,
        result
      });

      return { success: true, ...result };
    } catch (error) {
      logger.error('Failed to sync audit log entry', { 
        error: error.message,
        entryId: auditLogEntry.id
      });
      throw error;
    }
  }

  /**
   * Get audit sync status
   * @returns {Object} - Sync status information
   */
  getStatus() {
    return {
      configured: this.isConfigured,
      enabled: this.syncEnabled,
      externalUrl: this.externalUrl,
      timestamp: new Date().toISOString()
    };
  }
}

module.exports = new AuditSyncAdapter();