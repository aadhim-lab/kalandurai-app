const { logger } = require('./logger');

/**
 * Execute a function with retry logic and exponential backoff
 * @param {Function} fn - Function to execute
 * @param {number} maxRetries - Maximum number of retries (default: 3)
 * @param {number} baseDelayMs - Base delay in milliseconds (default: 1000)
 * @param {Array} retryableErrors - Array of error messages that should trigger retries
 * @returns {Promise<any>} - Result of the function execution
 */
async function withRetry(fn, maxRetries = 3, baseDelayMs = 1000, retryableErrors = []) {
  let lastError;
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const result = await fn();
      logger.info('Function executed successfully', { 
        function: fn.name || 'anonymous', 
        attempt,
        retries: maxRetries
      });
      return result;
    } catch (error) {
      lastError = error;
      
      // Check if this error should trigger a retry
      const shouldRetry = retryableErrors.length === 0 || 
        retryableErrors.some(msg => error.message.includes(msg));
      
      if (!shouldRetry || attempt >= maxRetries) {
        logger.error('Function failed after all retries', { 
          function: fn.name || 'anonymous', 
          attempt,
          error: error.message
        });
        throw error;
      }
      
      const delay = baseDelayMs * Math.pow(2, attempt - 1); // Exponential backoff
      logger.warn('Function failed, retrying...', { 
        function: fn.name || 'anonymous', 
        attempt,
        delay,
        error: error.message
      });
      
      // Wait before retry
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  
  throw lastError;
}

/**
 * Execute a function with retry logic and exponential backoff (with default retryable errors)
 * @param {Function} fn - Function to execute
 * @param {number} maxRetries - Maximum number of retries (default: 3)
 * @param {number} baseDelayMs - Base delay in milliseconds (default: 1000)
 * @returns {Promise<any>} - Result of the function execution
 */
async function withRetryDefault(fn, maxRetries = 3, baseDelayMs = 1000) {
  // Default retryable errors for common network issues
  const defaultRetryableErrors = [
    'ECONNREFUSED',
    'ECONNRESET',
    'ETIMEDOUT',
    'ENOTFOUND',
    'network error',
    'timeout',
    'connection failed'
  ];
  
  return withRetry(fn, maxRetries, baseDelayMs, defaultRetryableErrors);
}

module.exports = {
  withRetry,
  withRetryDefault
};