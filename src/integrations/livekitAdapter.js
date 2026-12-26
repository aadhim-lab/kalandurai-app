const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const axios = require('axios');
const { logger } = require('../utils/logger');
const { withRetry } = require('../utils/retryHandler');

// LiveKit integration adapter
class LiveKitAdapter {
  constructor() {
    this.url = process.env.LIVEKIT_URL;
    this.apiKey = process.env.LIVEKIT_API_KEY;
    this.apiSecret = process.env.LIVEKIT_API_SECRET;
    
    // Validate required environment variables
    if (!this.url || !this.apiKey || !this.apiSecret) {
      logger.warn('LiveKit integration not configured - missing environment variables');
      this.isConfigured = false;
      return;
    }
    
    this.isConfigured = true;
    this.timeout = 5000; // 5 seconds timeout
    
    // Initialize axios instance with default config
    this.axiosInstance = axios.create({
      baseURL: this.url,
      timeout: this.timeout,
      headers: {
        'Authorization': `Bearer ${this.apiKey}:${this.apiSecret}`
      }
    });
  }

  /**
   * Check if LiveKit integration is properly configured
   * @returns {boolean} - Whether integration is configured
   */
  isReady() {
    return this.isConfigured;
  }

  /**
   * Generate a short-lived LiveKit access token for a user
   * @param {string} userId - User ID
   * @param {string} userName - User name
   * @param {string} roomName - Room name
   * @param {boolean} isHost - Whether user is meeting host
   * @returns {Promise<string>} - Signed JWT token
   */
  async generateToken(userId, userName, roomName, isHost = false) {
    if (!this.isConfigured) {
      throw new Error('LiveKit integration not configured');
    }

    try {
      const exp = Math.floor(Date.now() / 1000) + (2 * 60 * 60); // 2 hours
      
      const claims = {
        iss: this.apiKey,
        sub: userId,
        name: userName,
        exp,
        video: {
          room: roomName,
          roomJoin: true,
          canPublish: true,
          canSubscribe: true,
          canPublishData: true
        }
      };

      // Add host-specific permissions
      if (isHost) {
        claims.video.roomAdmin = true;
      }

      const token = jwt.sign(claims, this.apiSecret, { algorithm: 'HS256' });
      return token;
    } catch (error) {
      logger.error('Error generating LiveKit token:', error);
      throw new Error('Failed to generate LiveKit access token');
    }
  }

  /**
   * Create a meeting room in LiveKit
   * @param {string} roomName - Room name
   * @param {number} maxParticipants - Maximum participants allowed
   * @returns {Promise<Object>} - Room creation result
   */
  async createRoom(roomName, maxParticipants = 50) {
    if (!this.isConfigured) {
      throw new Error('LiveKit integration not configured');
    }

    try {
      const response = await withRetry(async () => {
        return await this.axiosInstance.post('/rooms', {
          name: roomName,
          maxParticipants,
          emptyTimeout: 300 // 5 minutes
        });
      });
      
      return response.data;
    } catch (error) {
      logger.error('Error creating LiveKit room:', error);
      throw new Error('Failed to create meeting room in LiveKit');
    }
  }

  /**
   * Delete a meeting room in LiveKit
   * @param {string} roomName - Room name
   * @returns {Promise<void>} - Deletion result
   */
  async deleteRoom(roomName) {
    if (!this.isConfigured) {
      throw new Error('LiveKit integration not configured');
    }

    try {
      await withRetry(async () => {
        return await this.axiosInstance.delete(`/rooms/${encodeURIComponent(roomName)}`);
      });
    } catch (error) {
      logger.error('Error deleting LiveKit room:', error);
      throw new Error('Failed to delete meeting room in LiveKit');
    }
  }

  /**
   * Get room info from LiveKit
   * @param {string} roomName - Room name
   * @returns {Promise<Object>} - Room information
   */
  async getRoomInfo(roomName) {
    if (!this.isConfigured) {
      throw new Error('LiveKit integration not configured');
    }

    try {
      const response = await withRetry(async () => {
        return await this.axiosInstance.get(`/rooms/${encodeURIComponent(roomName)}`);
      });
      
      return response.data;
    } catch (error) {
      logger.error('Error getting LiveKit room info:', error);
      throw new Error('Failed to get meeting room information from LiveKit');
    }
  }

  /**
   * Mute a participant in a room
   * @param {string} roomName - Room name
   * @param {string} participantIdentity - Participant identity
   * @param {boolean} muted - Whether to mute or unmute
   * @returns {Promise<void>} - Result of mute operation
   */
  async muteParticipant(roomName, participantIdentity, muted = true) {
    if (!this.isConfigured) {
      throw new Error('LiveKit integration not configured');
    }

    try {
      await withRetry(async () => {
        return await this.axiosInstance.patch(`/rooms/${encodeURIComponent(roomName)}/participants/${participantIdentity}`, {
          muted
        });
      });
    } catch (error) {
      logger.error('Error muting participant in LiveKit:', error);
      throw new Error('Failed to mute participant in LiveKit');
    }
  }

  /**
   * Remove a participant from a room
   * @param {string} roomName - Room name
   * @param {string} participantIdentity - Participant identity
   * @returns {Promise<void>} - Result of removal operation
   */
  async removeParticipant(roomName, participantIdentity) {
    if (!this.isConfigured) {
      throw new Error('LiveKit integration not configured');
    }

    try {
      await withRetry(async () => {
        return await this.axiosInstance.delete(`/rooms/${encodeURIComponent(roomName)}/participants/${participantIdentity}`);
      });
    } catch (error) {
      logger.error('Error removing participant from LiveKit:', error);
      throw new Error('Failed to remove participant from LiveKit');
    }
  }

  /**
   * Lock a meeting room
   * @param {string} roomName - Room name
   * @returns {Promise<void>} - Result of lock operation
   */
  async lockRoom(roomName) {
    if (!this.isConfigured) {
      throw new Error('LiveKit integration not configured');
    }

    try {
      await withRetry(async () => {
        return await this.axiosInstance.put(`/rooms/${encodeURIComponent(roomName)}/lock`, { locked: true });
      });
    } catch (error) {
      logger.error('Error locking LiveKit room:', error);
      throw new Error('Failed to lock meeting room in LiveKit');
    }
  }

  /**
   * Unlock a meeting room
   * @param {string} roomName - Room name
   * @returns {Promise<void>} - Result of unlock operation
   */
  async unlockRoom(roomName) {
    if (!this.isConfigured) {
      throw new Error('LiveKit integration not configured');
    }

    try {
      await withRetry(async () => {
        return await this.axiosInstance.put(`/rooms/${encodeURIComponent(roomName)}/lock`, { locked: false });
      });
    } catch (error) {
      logger.error('Error unlocking LiveKit room:', error);
      throw new Error('Failed to unlock meeting room in LiveKit');
    }
  }
}

module.exports = new LiveKitAdapter();