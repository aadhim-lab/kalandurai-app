const { getIntegrationStatus, performHealthCheck } = require('../services/integrationService');
const { logger } = require('../utils/logger');

/**
 * Get integration status
 * @param {Object} req - HTTP request object
 * @param {Object} res - HTTP response object
 */
const getIntegrationStatusController = async (req, res) => {
  try {
    const status = await getIntegrationStatus();
    res.json(status);
  } catch (error) {
    logger.error('Error getting integration status', { error: error.message });
    res.status(500).json({ error: 'Failed to get integration status' });
  }
};

/**
 * Get health check results
 * @param {Object} req - HTTP request object
 * @param {Object} res - HTTP response object
 */
const getHealthCheckController = async (req, res) => {
  try {
    const healthResults = await performHealthCheck();
    res.json(healthResults);
  } catch (error) {
    logger.error('Error performing health check', { error: error.message });
    res.status(500).json({ error: 'Failed to perform health check' });
  }
};

/**
 * Force synchronization of data
 * @param {Object} req - HTTP request object
 * @param {Object} res - HTTP response object
 */
const forceSyncController = async (req, res) => {
  try {
    const { type, data } = req.body;
    
    if (!type || !data) {
      return res.status(400).json({ error: 'Type and data are required' });
    }
    
    const result = await synchronizeData(type, data);
    res.json(result);
  } catch (error) {
    logger.error('Error forcing synchronization', { error: error.message });
    res.status(500).json({ error: 'Failed to synchronize data' });
  }
};

module.exports = {
  getIntegrationStatusController,
  getHealthCheckController,
  forceSyncController
};