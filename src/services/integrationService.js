const { getPool } = require('../config/db');
const { logger } = require('../utils/logger');
const LiveKitAdapter = require('../integrations/livekitAdapter');
const EmailService = require('../integrations/emailService');
const MFAService = require('../integrations/mfaService');
const AuditSyncAdapter = require('../integrations/auditSyncAdapter');
const UserSyncAdapter = require('../integrations/userSyncAdapter');
const MeetingSyncAdapter = require('../integrations/meetingSyncAdapter');

/**
 * Get status of all integrations
 * @returns {Promise<Object>} - Integration status information
 */
const getIntegrationStatus = async () => {
  try {
    const status = {
      livekit: LiveKitAdapter.getStatus(),
      email: EmailService.getStatus(),
      mfa: MFAService.getStatus(),
      auditSync: AuditSyncAdapter.getStatus(),
      userSync: UserSyncAdapter.getStatus(),
      meetingSync: MeetingSyncAdapter.getStatus()
    };

    // Check if LiveKit is properly configured
    if (!process.env.LIVEKIT_URL || !process.env.LIVEKIT_API_KEY || !process.env.LIVEKIT_API_SECRET) {
      status.livekit.configured = false;
      status.livekit.error = 'Missing LiveKit configuration';
    }

    // Check if email service is properly configured
    if (!process.env.EMAIL_SERVICE_URL || !process.env.EMAIL_SERVICE_API_KEY) {
      status.email.configured = false;
      status.email.error = 'Missing email service configuration';
    }

    // Check if MFA service is properly configured
    if (!process.env.MFA_SERVICE_URL || !process.env.MFA_SERVICE_API_KEY) {
      status.mfa.configured = false;
      status.mfa.error = 'Missing MFA service configuration';
    }

    return status;
  } catch (error) {
    logger.error('Error getting integration status', { error: error.message });
    throw new Error('Failed to get integration status');
  }
};

/**
 * Perform health check on all integrations
 * @returns {Promise<Object>} - Health check results
 */
const performHealthCheck = async () => {
  try {
    const status = await getIntegrationStatus();
    
    const healthResults = {};
    
    // Check each integration for health
    for (const [integrationName, integrationStatus] of Object.entries(status)) {
      if (!integrationStatus.configured) {
        healthResults[integrationName] = {
          status: 'unconfigured',
          error: integrationStatus.error || 'Not configured'
        };
        continue;
      }
      
      // For integrations that support health checks
      if (integrationName === 'livekit') {
        try {
          const liveKitHealth = await LiveKitAdapter.healthCheck();
          healthResults[integrationName] = {
            status: liveKitHealth ? 'healthy' : 'unhealthy',
            error: liveKitHealth ? null : 'LiveKit connection failed'
          };
        } catch (error) {
          healthResults[integrationName] = {
            status: 'unhealthy',
            error: error.message
          };
        }
      } else if (integrationName === 'email') {
        try {
          const emailHealth = await EmailService.healthCheck();
          healthResults[integrationName] = {
            status: emailHealth ? 'healthy' : 'unhealthy',
            error: emailHealth ? null : 'Email service connection failed'
          };
        } catch (error) {
          healthResults[integrationName] = {
            status: 'unhealthy',
            error: error.message
          };
        }
      } else if (integrationName === 'mfa') {
        try {
          const mfaHealth = await MFAService.healthCheck();
          healthResults[integrationName] = {
            status: mfaHealth ? 'healthy' : 'unhealthy',
            error: mfaHealth ? null : 'MFA service connection failed'
          };
        } catch (error) {
          healthResults[integrationName] = {
            status: 'unhealthy',
            error: error.message
          };
        }
      } else {
        // For other integrations, assume healthy if configured
        healthResults[integrationName] = {
          status: 'healthy'
        };
      }
    }
    
    return healthResults;
  } catch (error) {
    logger.error('Error performing health check', { error: error.message });
    throw new Error('Failed to perform health check');
  }
};

/**
 * Synchronize data with external systems
 * @param {string} syncType - Type of synchronization (user, meeting, audit)
 * @param {Object} data - Data to synchronize
 * @returns {Promise<Object>} - Sync result
 */
const synchronizeData = async (syncType, data) => {
  try {
    let result;
    
    switch (syncType) {
      case 'user':
        result = await UserSyncAdapter.processUser(data);
        break;
      case 'meeting':
        result = await MeetingSyncAdapter.processMeeting(data);
        break;
      case 'audit':
        result = await AuditSyncAdapter.processAuditLog(data);
        break;
      default:
        throw new Error(`Unknown sync type: ${syncType}`);
    }
    
    return result;
  } catch (error) {
    logger.error('Error synchronizing data', { error: error.message, syncType });
    throw new Error(`Failed to synchronize ${syncType} data`);
  }
};

module.exports = {
  getIntegrationStatus,
  performHealthCheck,
  synchronizeData
};