const { getPool } = require('../config/db');
const { logger } = require('../utils/logger');
const { withRetry } = require('../utils/retryHandler');
const { withTimeout } = require('../utils/timeoutHandler');

/**
 * Meeting data synchronization adapter
 */
class MeetingSyncAdapter {
  constructor() {
    this.isConfigured = true;
    this.syncEnabled = process.env.MEETING_SYNC_ENABLED === 'true';
    this.externalUrl = process.env.MEETING_SYNC_EXTERNAL_URL || null;
    this.apiKey = process.env.MEETING_SYNC_API_KEY || null;
  }

  /**
   * Check if meeting sync service is properly configured
   * @returns {boolean} - Whether service is configured
   */
  isReady() {
    return this.isConfigured && this.syncEnabled && this.externalUrl && this.apiKey;
  }

  /**
   * Process meeting record for synchronization
   * @param {Object} meetingRecord - Meeting record to sync
   * @returns {Promise<Object>} - Sync result
   */
  async processMeeting(meetingRecord) {
    if (!this.syncEnabled) {
      logger.info('Meeting sync is disabled');
      return { success: true, skipped: true };
    }

    if (!this.isReady()) {
      logger.warn('Meeting sync service not properly configured', {
        configured: this.isConfigured,
        enabled: this.syncEnabled,
        externalUrl: this.externalUrl,
        apiKey: this.apiKey
      });
      return { success: false, error: 'Meeting sync service not configured' };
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
              id: meetingRecord.id,
              title: meetingRecord.title,
              host_id: meetingRecord.host_id,
              scheduled_start: meetingRecord.scheduled_start,
              scheduled_end: meetingRecord.scheduled_end,
              actual_start: meetingRecord.actual_start,
              actual_end: meetingRecord.actual_end,
              passcode: meetingRecord.passcode
            })
          });

          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }

          return await response.json();
        }, 3), // Retry up to 3 times
        8000 // 8 second timeout
      );

      logger.info('Meeting record synced successfully', { 
        id: meetingRecord.id,
        result
      });

      return { success: true, ...result };
    } catch (error) {
      logger.error('Failed to sync meeting record', { 
        error: error.message,
        recordId: meetingRecord.id
      });
      throw error;
    }
  }

  /**
   * Get meeting sync status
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

module.exports = new MeetingSyncAdapter();