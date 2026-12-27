const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/authMiddleware');
const { 
  getAuditLogEntries,
  getUserAuditLogEntries,
  getSystemEventsAuditLogEntries
} = require('../controllers/auditController');

// Admin protected routes for audit logs
router.get('/audit', authenticate, authorize(['admin']), getAuditLogEntries);
router.get('/audit/users/:userId', authenticate, authorize(['admin']), getUserAuditLogEntries);
router.get('/audit/system-events', authenticate, authorize(['admin']), getSystemEventsAuditLogEntries);

module.exports = router;