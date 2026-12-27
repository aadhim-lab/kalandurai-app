const { Pool } = require('pg');
const { logger } = require('../utils/logger');

let pool;

/**
 * Initialize database connection
 */
function initializeDatabase() {
  // Create a new pool with connection configuration
  pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 20, // Maximum number of clients in the pool
    idleTimeoutMillis: 30000, // Close idle clients after 30 seconds
    connectionTimeoutMillis: 5000, // Return an error after 5 seconds if connection could not be established
  });

  // Test the connection
  pool.query('SELECT NOW()', (err, res) => {
    if (err) {
      logger.error('Database connection error:', err.stack);
      throw new Error('Failed to connect to database');
    }
    logger.info('Database connected successfully');
  });

  // Handle pool errors
  pool.on('error', (err) => {
    logger.error('Unexpected error on idle client', err);
    process.exit(1);
  });
}

/**
 * Get database pool
 * @returns {Object} Database pool
 */
function getPool() {
  if (!pool) {
    throw new Error('Database pool not initialized');
  }
  return pool;
}

module.exports = {
  initializeDatabase,
  getPool
};
