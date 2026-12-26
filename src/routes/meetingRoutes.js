const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/authMiddleware');
const { validateMeetingCreate, validateMeetingJoin, validateHostAction } = require('../middleware/validationMiddleware');
const { createMeeting, getMeeting, joinMeeting, leaveMeeting, hostAction, getMeetingParticipants } = require('../controllers/meetingController');

// Public routes (for meeting join)
router.post('/join', validateMeetingJoin, joinMeeting);

// Protected routes
router.post('/', authenticate, validateMeetingCreate, createMeeting);
router.get('/:id', authenticate, getMeeting);
router.delete('/:id/leave', authenticate, leaveMeeting);
router.post('/:id/host-action', authenticate, validateHostAction, hostAction);
router.get('/:id/participants', authenticate, getMeetingParticipants);

module.exports = router;