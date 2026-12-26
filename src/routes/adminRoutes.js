const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/authMiddleware');
const { validateUserUpdate, validatePolicyUpdate } = require('../middleware/validationMiddleware');
const { 
  getAllUsers,
  getUserById,
  updateUserRole,
  deactivateUser,
  activateUser,
  getAllMeetings,
  getMeetingDetails,
  getUsageReport,
  getMeetingPolicies,
  updateMeetingPolicy
} = require('../controllers/adminController');

// Admin protected routes
router.get('/users', authenticate, authorize(['admin']), getAllUsers);
router.get('/users/:id', authenticate, authorize(['admin']), getUserById);
router.put('/users/:id/role', authenticate, authorize(['admin']), validateUserUpdate, updateUserRole);
router.patch('/users/:id/deactivate', authenticate, authorize(['admin']), deactivateUser);
router.patch('/users/:id/activate', authenticate, authorize(['admin']), activateUser);

router.get('/meetings', authenticate, authorize(['admin']), getAllMeetings);
router.get('/meetings/:id', authenticate, authorize(['admin']), getMeetingDetails);
router.get('/reports/usage', authenticate, authorize(['admin']), getUsageReport);

router.get('/policies', authenticate, authorize(['admin']), getMeetingPolicies);
router.put('/policies/:name', authenticate, authorize(['admin']), validatePolicyUpdate, updateMeetingPolicy);

module.exports = router;