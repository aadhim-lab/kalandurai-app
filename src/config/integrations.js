const { logger } = require('../utils/logger');

/**
 * Load and validate integration configuration from environment variables
 * @returns {Object} - Integration configuration
 */
function loadIntegrationConfig() {
  const config = {
    // LiveKit configuration
    livekit: {
      url: process.env.LIVEKIT_URL || null,
      apiKey: process.env.LIVEKIT_API_KEY || null,
      apiSecret: process.env.LIVEKIT_API_SECRET || null,
      configured: false
    },
    
    // Email service configuration
    email: {
      smtpHost: process.env.EMAIL_SMTP_HOST || null,
      smtpPort: parseInt(process.env.EMAIL_SMTP_PORT) || 587,
      smtpUsername: process.env.EMAIL_SMTP_USERNAME || null,
      smtpPassword: process.env.EMAIL_SMTP_PASSWORD || null,
      fromEmail: process.env.EMAIL_FROM || 'noreply@kalandurai.com',
      configured: false
    },
    
    // MFA service configuration
    mfa: {
      issuer: process.env.MFA_ISSUER || 'Kalandurai',
      algorithm: process.env.MFA_ALGORITHM || 'SHA1',
      digits: parseInt(process.env.MFA_DIGITS) || 6,
      period: parseInt(process.env.MFA_PERIOD) || 30,
      configured: false
    },
    
    // Audit sync configuration
    auditSync: {
      enabled: process.env.AUDIT_SYNC_ENABLED === 'true',
      endpoint: process.env.AUDIT_SYNC_ENDPOINT || null,
      apiKey: process.env.AUDIT_SYNC_API_KEY || null,
      configured: false
    },
    
    // Meeting sync configuration
    meetingSync: {
      enabled: process.env.MEETING_SYNC_ENABLED === 'true',
      endpoint: process.env.MEETING_SYNC_ENDPOINT || null,
      apiKey: process.env.MEETING_SYNC_API_KEY || null,
      configured: false
    },
    
    // User sync configuration
    userSync: {
      enabled: process.env.USER_SYNC_ENABLED === 'true',
      endpoint: process.env.USER_SYNC_ENDPOINT || null,
      apiKey: process.env.USER_SYNC_API_KEY || null,
      configured: false
    }
  };

  // Validate LiveKit configuration
  if (config.livekit.url && config.livekit.apiKey && config.livekit.apiSecret) {
    config.livekit.configured = true;
  }

  // Validate email configuration
  if (config.email.smtpHost && config.email.smtpUsername && config.email.smtpPassword) {
    config.email.configured = true;
  }

  // Validate audit sync configuration
  if (config.auditSync.enabled && config.auditSync.endpoint && config.auditSync.apiKey) {
    config.auditSync.configured = true;
  }

  // Validate meeting sync configuration
  if (config.meetingSync.enabled && config.meetingSync.endpoint && config.meetingSync.apiKey) {
    config.meetingSync.configured = true;
  }

  // Validate user sync configuration
  if (config.userSync.enabled && config.userSync.endpoint && config.userSync.apiKey) {
    config.userSync.configured = true;
  }

  logger.info('Integration configuration loaded', { 
    livekit: config.livekit.configured,
    email: config.email.configured,
    mfa: config.mfa.configured,
    auditSync: config.auditSync.configured,
    meetingSync: config.meetingSync.configured,
    userSync: config.userSync.configured
  });

  return config;
}

module.exports = {
  loadIntegrationConfig
};