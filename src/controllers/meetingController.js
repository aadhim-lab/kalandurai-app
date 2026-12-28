const { createMeeting, joinMeeting, getMeetingDetails, updateMeetingStart, updateMeetingEnd, addParticipant, removeParticipant, lockMeeting, unlockMeeting, getMeetingPolicies } = require('../services/meetingService');
const { validateMeeting, validateJoinMeeting } = require('../middleware/validationMiddleware');
const { authenticate, authorize } = require('../middleware/authMiddleware');

/**
 * Create a new meeting
 * @param {Object} req - HTTP request object
 * @param {Object} res - HTTP response object
 */
const createNewMeeting = async (req, res) => {
  try {
    const meetingData = {
      ...req.body,
      host_id: req.user.id
    };
    const meeting = await createMeeting(meetingData);
    res.status(201).json(meeting);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

/**
 * Join a meeting
 * @param {Object} req - HTTP request object
 * @param {Object} res - HTTP response object
 */
const joinMeetingHandler = async (req, res) => {
  try {
    const { meeting_id, passcode } = req.body;
    const participant = await joinMeeting(meeting_id, passcode, req.user.id);
    res.json(participant);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

/**
 * Get meeting details
 * @param {Object} req - HTTP request object
 * @param {Object} res - HTTP response object
 */
const getMeetingDetailsHandler = async (req, res) => {
  try {
    const meeting = await getMeetingDetails(req.params.id);
    res.json(meeting);
  } catch (error) {
    res.status(404).json({ error: error.message });
  }
};

/**
 * Update meeting start time
 * @param {Object} req - HTTP request object
 * @param {Object} res - HTTP response object
 */
const updateMeetingStart = async (req, res) => {
  try {
    const meeting = await updateMeetingStart(req.params.id);
    res.json(meeting);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

/**
 * Update meeting end time
 * @param {Object} req - HTTP request object
 * @param {Object} res - HTTP response object
 */
const updateMeetingEnd = async (req, res) => {
  try {
    const meeting = await updateMeetingEnd(req.params.id);
    res.json(meeting);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

/**
 * Add participant to meeting
 * @param {Object} req - HTTP request object
 * @param {Object} res - HTTP response object
 */
const addParticipant = async (req, res) => {
  try {
    const participant = await addParticipant(req.params.meetingId, req.body.userId);
    res.json(participant);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

/**
 * Remove participant from meeting
 * @param {Object} req - HTTP request object
 * @param {Object} res - HTTP response object
 */
const removeParticipant = async (req, res) => {
  try {
    const participant = await removeParticipant(req.params.meetingId, req.body.userId);
    res.json(participant);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

/**
 * Lock a meeting
 * @param {Object} req - HTTP request object
 * @param {Object} res - HTTP response object
 */
const lockMeeting = async (req, res) => {
  try {
    const meeting = await lockMeeting(req.params.id);
    res.json(meeting);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

/**
 * Unlock a meeting
 * @param {Object} req - HTTP request object
 * @param {Object} res - HTTP response object
 */
const unlockMeeting = async (req, res) => {
  try {
    const meeting = await unlockMeeting(req.params.id);
    res.json(meeting);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

/**
 * Get meeting policies
 * @param {Object} req - HTTP request object
 * @param {Object} res - HTTP response object
 */
const getMeetingPolicies = async (req, res) => {
  try {
    const policies = await getMeetingPolicies();
    res.json(policies);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

module.exports = {
  createNewMeeting,
  joinMeetingHandler,
  getMeetingDetailsHandler,
  updateMeetingStart,
  updateMeetingEnd,
  addParticipant,
  removeParticipant,
  lockMeeting,
  unlockMeeting,
  getMeetingPolicies
};
