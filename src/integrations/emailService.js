const nodemailer = require('nodemailer');
const { logger } = require('../utils/logger');
const { withRetry } = require('../utils/retryHandler');

// Email service adapter
class EmailService {
  constructor() {
    this.isConfigured = false;
    
    // Check if email configuration is available
    if (process.env.EMAIL_HOST && process.env.EMAIL_PORT && process.env.EMAIL_USER && process.env.EMAIL_PASS) {
      this.isConfigured = true;
      
      // Create transporter with configuration
      this.transporter = nodemailer.createTransporter({
        host: process.env.EMAIL_HOST,
        port: parseInt(process.env.EMAIL_PORT),
        secure: process.env.EMAIL_SECURE === 'true',
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS
        },
        tls: {
          // Enable TLS verification in production, disable only for development
          rejectUnauthorized: process.env.NODE_ENV !== 'development'
        }
      });
      
      // Test connection on initialization
      this.testConnection();
    } else {
      logger.warn('Email service not configured - missing environment variables');
    }
  }

  /**
   * Test email transporter connection
   * @private
   */
  async testConnection() {
    try {
      await this.transporter.verify();
      logger.info('Email transporter connection verified successfully');
    } catch (error) {
      logger.error('Email transporter connection failed:', error);
      throw new Error('Failed to verify email transporter connection');
    }
  }

  /**
   * Check if email service is properly configured
   * @returns {boolean} - Whether service is configured
   */
  isReady() {
    return this.isConfigured;
  }

  /**
   * Send registration confirmation email
   * @param {string} to - Recipient email address
   * @param {string} name - Recipient name
   * @returns {Promise<void>} - Result of sending email
   */
  async sendRegistrationEmail(to, name) {
    if (!this.isConfigured) {
      throw new Error('Email service not configured');
    }

    try {
      await withRetry(async () => {
        return await this.transporter.sendMail({
          from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
          to,
          subject: 'Welcome to Kalandurai!',
          html: `
            <h2>Welcome to Kalandurai, ${name}!</h2>
            <p>Your account has been successfully created.</p>
            <p>You can now start scheduling and joining video meetings.</p>
            <p>Best regards,<br>The Kalandurai Team</p>
          `
        });
      });
      
      logger.info(`Registration email sent to ${to}`);
    } catch (error) {
      logger.error('Error sending registration email:', error);
      throw new Error('Failed to send registration confirmation email');
    }
  }

  /**
   * Send meeting invitation email
   * @param {string} to - Recipient email address
   * @param {string} name - Recipient name
   * @param {Object} meetingData - Meeting details
   * @returns {Promise<void>} - Result of sending email
   */
  async sendMeetingInvitation(to, name, meetingData) {
    if (!this.isConfigured) {
      throw new Error('Email service not configured');
    }

    try {
      await withRetry(async () => {
        return await this.transporter.sendMail({
          from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
          to,
          subject: `Meeting Invitation: ${meetingData.title}`,
          html: `
            <h2>Meeting Invitation</h2>
            <p>Hello ${name},</p>
            <p>You have been invited to join a meeting:</p>
            <ul>
              <li><strong>Title:</strong> ${meetingData.title}</li>
              <li><strong>Date:</strong> ${new Date(meetingData.scheduled_time).toLocaleString()}</li>
              <li><strong>Meeting ID:</strong> ${meetingData.id}</li>
              <li><strong>Passcode:</strong> ${meetingData.passcode}</li>
            </ul>
            <p><a href="${process.env.WEBSITE_URL || 'https://kalandurai.com'}">Join Meeting</a></p>
            <p>Best regards,<br>The Kalandurai Team</p>
          `
        });
      });
      
      logger.info(`Meeting invitation email sent to ${to}`);
    } catch (error) {
      logger.error('Error sending meeting invitation email:', error);
      throw new Error('Failed to send meeting invitation email');
    }
  }

  /**
   * Send password reset email
   * @param {string} to - Recipient email address
   * @param {string} name - Recipient name
   * @param {string} resetToken - Password reset token
   * @returns {Promise<void>} - Result of sending email
   */
  async sendPasswordResetEmail(to, name, resetToken) {
    if (!this.isConfigured) {
      throw new Error('Email service not configured');
    }

    try {
      await withRetry(async () => {
        const resetUrl = `${process.env.WEBSITE_URL || 'https://kalandurai.com'}/reset-password?token=${resetToken}`;
        
        return await this.transporter.sendMail({
          from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
          to,
          subject: 'Password Reset Request',
          html: `
            <h2>Password Reset Request</h2>
            <p>Hello ${name},</p>
            <p>You requested a password reset. Click the link below to reset your password:</p>
            <p><a href="${resetUrl}">Reset Password</a></p>
            <p>This link will expire in 1 hour.</p>
            <p>If you did not request this, please ignore this email.</p>
            <p>Best regards,<br>The Kalandurai Team</p>
          `
        });
      });
      
      logger.info(`Password reset email sent to ${to}`);
    } catch (error) {
      logger.error('Error sending password reset email:', error);
      throw new Error('Failed to send password reset email');
    }
  }

  /**
   * Send notification email about meeting start
   * @param {string} to - Recipient email address
   * @param {string} name - Recipient name
   * @param {Object} meetingData - Meeting details
   * @returns {Promise<void>} - Result of sending email
   */
  async sendMeetingStartNotification(to, name, meetingData) {
    if (!this.isConfigured) {
      throw new Error('Email service not configured');
    }

    try {
      await withRetry(async () => {
        return await this.transporter.sendMail({
          from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
          to,
          subject: `Meeting Started: ${meetingData.title}`,
          html: `
            <h2>Meeting Started</h2>
            <p>Hello ${name},</p>
            <p>The meeting <strong>${meetingData.title}</strong> has started.</p>
            <ul>
              <li><strong>Meeting ID:</strong> ${meetingData.id}</li>
              <li><strong>Scheduled Time:</strong> ${new Date(meetingData.scheduled_time).toLocaleString()}</li>
            </ul>
            <p><a href="${process.env.WEBSITE_URL || 'https://kalandurai.com'}">Join Meeting</a></p>
            <p>Best regards,<br>The Kalandurai Team</p>
          `
        });
      });
      
      logger.info(`Meeting start notification email sent to ${to}`);
    } catch (error) {
      logger.error('Error sending meeting start notification email:', error);
      throw new Error('Failed to send meeting start notification email');
    }
  }
}

module.exports = new EmailService();
