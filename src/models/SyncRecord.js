const { getPool } = require('../config/db');
const { logger } = require('../utils/logger');

/**
 * Sync record model for managing outbox records that need synchronization to external systems
 */
class SyncRecord {
  constructor() {
    this.pool = getPool();
  }

  /**
   * Create a new sync record
   * @param {Object} recordData - Data for the sync record
   * @returns {Promise<Object>} - Created sync record
   */
  async create(recordData) {
    const query = `
      INSERT INTO sync_records (
        integration_name,
        record_type,
        record_id,
        data,
        status,
        retry_count,
        created_at,
        updated_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
      RETURNING *
    `;

    try {
      const { rows } = await this.pool.query(query, [
        recordData.integrationName,
        recordData.recordType,
        recordData.recordId,
        JSON.stringify(recordData.data),
        recordData.status || 'pending',
        recordData.retryCount || 0
      ]);

      logger.info('Created sync record', { 
        id: rows[0].id, 
        integration: recordData.integrationName 
      });

      return rows[0];
    } catch (error) {
      logger.error('Failed to create sync record', { 
        error: error.message,
        data: recordData 
      });
      throw error;
    }
  }

  /**
   * Get pending sync records for an integration
   * @param {string} integrationName - Name of the integration
   * @returns {Promise<Array>} - Array of pending sync records
   */
  async getPending(integrationName) {
    const query = `
      SELECT *
      FROM sync_records
      WHERE integration_name = $1 AND status = 'pending'
      ORDER BY created_at ASC
    `;

    try {
      const { rows } = await this.pool.query(query, [integrationName]);
      return rows;
    } catch (error) {
      logger.error('Failed to get pending sync records', { 
        integration: integrationName,
        error: error.message 
      });
      throw error;
    }
  }

  /**
   * Update sync record status
   * @param {number} id - Sync record ID
   * @param {Object} updateData - Data to update
   * @returns {Promise<Object>} - Updated sync record
   */
  async updateStatus(id, updateData) {
    const query = `
      UPDATE sync_records
      SET 
        status = $1,
        retry_count = $2,
        error_message = $3,
        updated_at = NOW()
      WHERE id = $4
      RETURNING *
    `;

    try {
      const { rows } = await this.pool.query(query, [
        updateData.status || 'pending',
        updateData.retryCount || 0,
        updateData.errorMessage || null,
        id
      ]);

      if (rows.length === 0) {
        throw new Error('Sync record not found');
      }

      logger.info('Updated sync record status', { 
        id, 
        status: updateData.status 
      });

      return rows[0];
    } catch (error) {
      logger.error('Failed to update sync record status', { 
        id,
        error: error.message 
      });
      throw error;
    }
  }

  /**
   * Mark sync record as processed
   * @param {number} id - Sync record ID
   * @returns {Promise<Object>} - Processed sync record
   */
  async markProcessed(id) {
    return this.updateStatus(id, { status: 'processed' });
  }

  /**
   * Mark sync record as failed
   * @param {number} id - Sync record ID
   * @param {string} errorMessage - Error message
   * @param {number} retryCount - Retry count
   * @returns {Promise<Object>} - Failed sync record
   */
  async markFailed(id, errorMessage, retryCount) {
    return this.updateStatus(id, { 
      status: 'failed', 
      errorMessage, 
      retryCount 
    });
  }

  /**
   * Get sync records for a specific integration with pagination
   * @param {string} integrationName - Name of the integration
   * @param {Object} options - Query options (limit, offset, status)
   * @returns {Promise<Object>} - Sync records and total count
   */
  async getByIntegration(integrationName, options = {}) {
    const limit = options.limit || 20;
    const offset = options.offset || 0;
    const status = options.status || null;

    let query = `
      SELECT *
      FROM sync_records
      WHERE integration_name = $1
    `;
    const params = [integrationName];

    if (status) {
      query += ' AND status = $2';
      params.push(status);
    }

    query += ' ORDER BY created_at DESC LIMIT $3 OFFSET $4';
    params.push(limit, offset);

    try {
      const { rows } = await this.pool.query(query, params);
      return rows;
    } catch (error) {
      logger.error('Failed to get sync records by integration', { 
        integration: integrationName,
        error: error.message 
      });
      throw error;
    }
  }

  /**
   * Get total count of sync records for an integration
   * @param {string} integrationName - Name of the integration
   * @param {string} status - Status filter (optional)
   * @returns {Promise<number>} - Total count of records
   */
  async getCount(integrationName, status = null) {
    let query = `
      SELECT COUNT(*) as total
      FROM sync_records
      WHERE integration_name = $1
    `;
    const params = [integrationName];

    if (status) {
      query += ' AND status = $2';
      params.push(status);
    }

    try {
      const { rows } = await this.pool.query(query, params);
      return parseInt(rows[0].total) || 0;
    } catch (error) {
      logger.error('Failed to get sync record count', { 
        integration: integrationName,
        error: error.message 
      });
      throw error;
    }
  }
}

module.exports = SyncRecord;