const { Pool } = require('pg');
const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

/**
 * Create a new meeting
 * @param {Object} meetingData - Meeting details
 * @returns {Object} Created meeting
 */
async function createMeeting(meetingData) {
  // Validate required fields
  if (!meetingData.title || !meetingData.meeting_id || !meetingData.passcode || !meetingData.host_id) {
    throw new Error('Title, meeting_id, passcode, and host_id are required');
  }

  // Check if meeting_id already exists
  const existingQuery = 'SELECT id FROM meetings WHERE meeting_id = $1';
  const existingResult = await pool.query(existingQuery, [meetingData.meeting_id]);
  
  if (existingResult.rows.length > 0) {
    throw new Error('Meeting ID already exists');
  }

  const query = `
    INSERT INTO meetings (title, meeting_id, passcode, host_id, scheduled_start, scheduled_end, is_locked, is_recorded)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    RETURNING *
  `;
  const values = [
    meetingData.title,
    meetingData.meeting_id,
    meetingData.passcode,
    meetingData.host_id,
    meetingData.scheduled_start,
    meetingData.scheduled_end,
    meetingData.is_locked || false,
    meetingData.is_recorded || false
  ];

  const result = await pool.query(query, values);
  return result.rows[0];
}

/**
 * Get a meeting by ID
 * @param {number} id - Meeting ID
 * @returns {Object} Meeting details
 */
async function getMeetingById(id) {
  const query = 'SELECT * FROM meetings WHERE id = $1';
  const result = await pool.query(query, [id]);
  return result.rows[0];
}

/**
 * Get a meeting by meeting_id
 * @param {string} meetingId - Meeting ID
 * @returns {Object} Meeting details
 */
async function getMeetingByMeetingId(meetingId) {
  const query = 'SELECT * FROM meetings WHERE meeting_id = $1';
  const result = await pool.query(query, [meetingId]);
  return result.rows[0];
}

/**
 * Update meeting start time
 * @param {number} id - Meeting ID
 * @returns {Object} Updated meeting
 */
async function updateMeetingStart(id) {
  const query = `
    UPDATE meetings 
    SET actual_start = CURRENT_TIMESTAMP 
    WHERE id = $1 
    RETURNING *
  `;
  const result = await pool.query(query, [id]);
  return result.rows[0];
}

/**
 * Update meeting end time
 * @param {number} id - Meeting ID
 * @returns {Object} Updated meeting
 */
async function updateMeetingEnd(id) {
  const query = `
    UPDATE meetings 
    SET actual_end = CURRENT_TIMESTAMP 
    WHERE id = $1 
    RETURNING *
  `;
  const result = await pool.query(query, [id]);
  return result.rows[0];
}

/**
 * Get all meetings for a user
 * @param {number} userId - User ID
 * @returns {Array} List of meetings
 */
async function getUserMeetings(userId) {
  const query = `
    SELECT m.*, u.first_name as host_first_name, u.last_name as host_last_name
    FROM meetings m
    JOIN users u ON m.host_id = u.id
    WHERE m.host_id = $1 OR m.id IN (
      SELECT meeting_id FROM participants WHERE user_id = $2
    )
    ORDER BY m.scheduled_start DESC
  `;
  const result = await pool.query(query, [userId, userId]);
  return result.rows;
}

/**
 * Get live meetings (ongoing)
 * @returns {Array} List of live meetings
 */
async function getLiveMeetings() {
  const query = `
    SELECT m.*, u.first_name as host_first_name, u.last_name as host_last_name
    FROM meetings m
    JOIN users u ON m.host_id = u.id
    WHERE m.actual_start IS NOT NULL AND m.actual_end IS NULL
    ORDER BY m.actual_start DESC
  `;
  const result = await pool.query(query);
  return result.rows;
}

/**
 * Get past meetings (completed)
 * @returns {Array} List of past meetings
 */
async function getPastMeetings() {
  const query = `
    SELECT m.*, u.first_name as host_first_name, u.last_name as host_last_name
    FROM meetings m
    JOIN users u ON m.host_id = u.id
    WHERE m.actual_end IS NOT NULL
    ORDER BY m.actual_end DESC
  `;
  const result = await pool.query(query);
  return result.rows;
}

/**
 * Get meeting participants
 * @param {number} meetingId - Meeting ID
 * @returns {Array} List of participants
 */
async function getMeetingParticipants(meetingId) {
  const query = `
    SELECT u.id, u.email, u.first_name, u.last_name, p.role, p.joined_at
    FROM participants p
    JOIN users u ON p.user_id = u.id
    WHERE p.meeting_id = $1
    ORDER BY p.joined_at DESC
  `;
  const result = await pool.query(query, [meetingId]);
  return result.rows;
}

/**
 * Add participant to meeting
 * @param {number} meetingId - Meeting ID
 * @param {number} userId - User ID
 * @param {string} role - Participant role
 * @returns {Object} Added participant
 */
async function addParticipant(meetingId, userId, role = 'participant') {
  const query = `
    INSERT INTO participants (meeting_id, user_id, role)
    VALUES ($1, $2, $3)
    RETURNING *
  `;
  const result = await pool.query(query, [meetingId, userId, role]);
  return result.rows[0];
}

/**
 * Remove participant from meeting
 * @param {number} meetingId - Meeting ID
 * @param {number} userId - User ID
 * @returns {Object} Removed participant
 */
async function removeParticipant(meetingId, userId) {
  const query = `
    DELETE FROM participants 
    WHERE meeting_id = $1 AND user_id = $2
    RETURNING *
  `;
  const result = await pool.query(query, [meetingId, userId]);
  return result.rows[0];
}

/**
 * Lock a meeting
 * @param {number} id - Meeting ID
 * @returns {Object} Updated meeting
 */
async function lockMeeting(id) {
  const query = `
    UPDATE meetings 
    SET is_locked = TRUE 
    WHERE id = $1 
    RETURNING *
  `;
  const result = await pool.query(query, [id]);
  return result.rows[0];
}

/**
 * Unlock a meeting
 * @param {number} id - Meeting ID
 * @returns {Object} Updated meeting
 */
async function unlockMeeting(id) {
  const query = `
    UPDATE meetings 
    SET is_locked = FALSE 
    WHERE id = $1 
    RETURNING *
  `;
  const result = await pool.query(query, [id]);
  return result.rows[0];
}

/**
 * Get meeting policies
 * @returns {Array} Meeting policies
 */
async function getMeetingPolicies() {
  const query = 'SELECT * FROM meeting_policies';
  const result = await pool.query(query);
  return result.rows;
}

module.exports = {
  createMeeting,
  getMeetingById,
  getMeetingByMeetingId,
  updateMeetingStart,
  updateMeetingEnd,
  getUserMeetings,
  getLiveMeetings,
  getPastMeetings,
  getMeetingParticipants,
  addParticipant,
  removeParticipant,
  lockMeeting,
  unlockMeeting,
  getMeetingPolicies
};
