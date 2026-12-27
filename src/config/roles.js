const { logger } = require('../utils/logger');

// Role definitions
const ROLES = {
  ADMIN: 'admin',
  HOST: 'host',
  PARTICIPANT: 'participant',
  GUEST: 'guest'
};

/**
 * Check if user has required role
 * @param {Object} user - User object with role property
 * @param {string} requiredRole - Required role to check
 * @returns {boolean} True if user has required role
 */
function hasRequiredRole(user, requiredRole) {
  if (!user || !user.role) {
    logger.warn('User or user role not found');
    return false;
  }
  
  // Admin can do anything
  if (user.role === ROLES.ADMIN) {
    return true;
  }
  
  // Check specific role requirements
  switch (requiredRole) {
    case 'admin':
      return user.role === ROLES.ADMIN;
    case 'host':
      return user.role === ROLES.ADMIN || user.role === ROLES.HOST;
    default:
      return false;
  }
}

/**
 * Middleware to check admin access
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 */
function requireAdmin(req, res, next) {
  if (!req.user || !hasRequiredRole(req.user, 'admin')) {
    return res.status(403).json({ 
      error: 'Access denied. Admin privileges required.' 
    });
  }
  next();
}

/**
 * Middleware to check host access
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 */
function requireHost(req, res, next) {
  if (!req.user || !hasRequiredRole(req.user, 'host')) {
    return res.status(403).json({ 
      error: 'Access denied. Host privileges required.' 
    });
  }
  next();
}

module.exports = {
  ROLES,
  hasRequiredRole,
  requireAdmin,
  requireHost
};
