const { logger } = require('./logger');

/**
 * Execute a function with a configurable timeout
 * @param {Function} fn - Function to execute
 * @param {number} timeoutMs - Timeout in milliseconds (default: 5000)
 * @returns {Promise<any>} - Result of the function execution
 */
async function withTimeout(fn, timeoutMs = 5000) {
  const timeoutPromise = new Promise((_, reject) => {
    setTimeout(() => {
      reject(new Error(`Function timed out after ${timeoutMs}ms`));
    }, timeoutMs);
  });

  try {
    const result = await Promise.race([fn(), timeoutPromise]);
    logger.info('Function completed within timeout', { 
      function: fn.name || 'anonymous', 
      timeout: timeoutMs
    });
    return result;
  } catch (error) {
    logger.error('Function timed out', { 
      function: fn.name || 'anonymous', 
      timeout: timeoutMs,
      error: error.message
    });
    throw error;
  }
}

module.exports = {
  withTimeout
};
