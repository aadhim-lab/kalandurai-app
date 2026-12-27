const { getPool } = require('../config/db');
const { logger } = require('../utils/logger');

/**
 * Integration status model for tracking third-party integration health
 */
class IntegrationStatus {
  constructor() {
    this.pool = getPool();
  }

  /**
   * Get all integration statuses
   * @returns {Promise<Array>} - Array of integration status objects
   */
  async getAll() {
    const query = `
      SELECT 
        id,
        integration_name,
        is_configured,
        is_healthy,
        last_checked,
        error_message,
        health_details
      FROM integration_status 
      ORDER BY last_checked DESC
    `;
    
    try {
      const { rows } = await this.pool.query(query);
      return rows;
    } catch (error) {
      logger.error('Failed to get integration statuses', { error: error.message });
      throw error;
    }
  }

  /**
   * Get status for a specific integration
   * @param {string} integrationName - Name of the integration
   * @returns {Promise<Object>} - Integration status object
   */
  async getByName(integrationName) {
    const query = `
      SELECT 
        id,
        integration_name,
        is_configured,
        is_healthy,
        last_checked,
        error_message,
        health_details
      FROM integration_status 
      WHERE integration_name = $1
    `;
    
    try {
      const { rows } = await this.pool.query(query, [integrationName]);
      return rows[0] || null;
    } catch (error) {
      logger.error('Failed to get integration status', { 
        integration: integrationName,
        error: error.message 
      });
      throw error;
    }
  }

  /**
   * Update integration status
   * @param {string} integrationName - Name of the integration
   * @param {Object} statusData - Status data to update
   * @returns {Promise<Object>} - Updated status object
   */
  async update(integrationName, statusData) {
    const query = `
      INSERT INTO integration_status (
        integration_name,
        is_configured,
        is_healthy,
        last_checked,
        error_message,
        health_details
      )
      VALUES ($1, $2, $3, NOW(), $4, $5)
      ON CONFLICT (integration_name) 
      DO UPDATE SET
        is_configured = EXCLUDED.is_configured,
        is_healthy = EXCLUDED.is_healthy,
        last_checked = EXCLUDED.last_checked,
        error_message = EXCLUDED.error_message,
        health_details = EXCLUDED.health_details
      RETURNING *
    `;
    
    try {
      const { rows } = await this.pool.query(query, [
        integrationName,
        statusData.isConfigured || false,
        statusData.isHealthy || false,
        statusData.errorMessage || null,
        JSON.stringify(statusData.healthDetails || {})
      ]);
      
      logger.info('Updated integration status', { 
        integration: integrationName,
        healthy: statusData.isHealthy 
      });
      
      return rows[0];
    } catch (error) {
      logger.error('Failed to update integration status', { 
        integration: integrationName,
        error: error.message 
      });
      throw error;
    }
  }

  /**
   * Initialize default integration statuses
   */
  async initializeDefaultStatuses() {
    const defaultIntegrations = [
      'livekit',
      'email',
      'mfa',
      'audit_sync',
      'meeting_sync',
      'user_sync'
    ];
    
    for (const integration of defaultIntegrations) {
      try {
        await this.update(integration, {
          isConfigured: false,
          isHealthy: false,
          errorMessage: 'Not initialized',
          healthDetails: {}
        });
      } catch (error) {
        logger.error('Failed to initialize integration status', { 
          integration,
          error: error.message 
        });
      }
    }
  }
}

module.exports = IntegrationStatus;
