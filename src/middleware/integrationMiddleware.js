const { getIntegrationStatus } = require('../services/integrationService');
const { logger } = require('../utils/logger');

/**
 * Middleware to check integration status and handle integration-specific errors
 */
const integrationMiddleware = async (req, res, next) => {
  try {
    const status = await getIntegrationStatus();
    
    // Check if required integrations are configured
    const requiredIntegrations = ['livekit', 'email', 'mfa'];
    const missingIntegrations = requiredIntegrations.filter(integration => {
      return !status[integration] || !status[integration].configured;
    });
    
    if (missingIntegrations.length > 0) {
      logger.warn('Missing required integrations', { missing: missingIntegrations });
      return res.status(503).json({
        error: 'Required integrations not configured',
        missing: missingIntegrations
      });
    }
    
    // Add integration status to request object for use in controllers
    req.integrationStatus = status;
    next();
  } catch (error) {
    logger.error('Integration middleware error', { error: error.message });
    return res.status(500).json({ error: 'Internal server error' });
  }
};

/**
 * Check specific integration status
 */
const checkIntegrationStatus = async (integrationName) => {
  try {
    const status = await getIntegrationStatus();
    return status[integrationName] || null;
  } catch (error) {
    logger.error(`Error checking ${integrationName} integration status`, { error: error.message });
    return null;
  }
};

module.exports = {
  integrationMiddleware,
  checkIntegrationStatus
};