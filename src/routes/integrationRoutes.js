const express = require('express');
const router = express.Router();
const { 
  getIntegrationStatusController, 
  getHealthCheckController, 
  forceSyncController 
} = require('../controllers/integrationController');
const { integrationMiddleware } = require('../middleware/integrationMiddleware');

// All integration routes are protected by integration middleware
router.get('/status', integrationMiddleware, getIntegrationStatusController);
router.get('/health', integrationMiddleware, getHealthCheckController);
router.post('/sync', integrationMiddleware, forceSyncController);

module.exports = router;