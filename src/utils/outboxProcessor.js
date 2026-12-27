const { logger } = require('./logger');
const { getPool } = require('../config/db');
const { withRetryDefault } = require('./retryHandler');

/**
 * Process outbox records for synchronization
 * @param {Object} syncAdapter - Adapter for external system synchronization
 * @param {string} adapterName - Name of the adapter for logging
 * @param {number} batchSize - Number of records to process in one batch (default: 10)
 * @param {number} delayMs - Delay between batches in milliseconds (default: 1000)
 */
async function processOutbox(syncAdapter, adapterName, batchSize = 10, delayMs = 1000) {
  const pool = getPool();

  try {
    // Get pending records from outbox
    const selectQuery = `
      SELECT id, record_type, record_data, created_at, status 
      FROM sync_records 
      WHERE status = 'pending' 
      ORDER BY created_at ASC 
      LIMIT $1
    `;
    
    const { rows: pendingRecords } = await pool.query(selectQuery, [batchSize]);
    
    if (pendingRecords.length === 0) {
      logger.info('No pending records in outbox', { adapter: adapterName });
      return;
    }
    
    logger.info('Processing outbox records', { 
      count: pendingRecords.length, 
      adapter: adapterName 
    });
    
    // Process each record
    for (const record of pendingRecords) {
      try {
        // Use retry logic for external calls
        await withRetryDefault(async () => {
          const result = await syncAdapter.sync(record.record_type, record.record_data);
          
          // Update record status to completed
          const updateQuery = `
            UPDATE sync_records 
            SET status = 'completed', updated_at = NOW(), result = $1
            WHERE id = $2
          `;
          
          await pool.query(updateQuery, [JSON.stringify(result), record.id]);
          
          logger.info('Successfully synced record', { 
            recordId: record.id, 
            adapter: adapterName,
            type: record.record_type 
          });
        }, 3, 1000);
        
      } catch (error) {
        // Update record status to failed
        const updateQuery = `
          UPDATE sync_records 
          SET status = 'failed', updated_at = NOW(), error_message = $1
          WHERE id = $2
        `;
        
        await pool.query(updateQuery, [error.message, record.id]);
        
        logger.error('Failed to sync record', { 
          recordId: record.id, 
          adapter: adapterName,
          error: error.message 
        });
      }
    }
    
    // Add delay between batches
    if (delayMs > 0) {
      await new Promise(resolve => setTimeout(resolve, delayMs));
    }
    
  } catch (error) {
    logger.error('Error processing outbox', { 
      adapter: adapterName,
      error: error.message 
    });
    throw error;
  }
}

/**
 * Add a record to the outbox for synchronization
 * @param {string} recordType - Type of record (e.g., 'user', 'meeting', 'audit')
 * @param {Object} recordData - Data to synchronize
 */
async function addToOutbox(recordType, recordData) {
  const pool = getPool();
  
  const insertQuery = `
    INSERT INTO sync_records (record_type, record_data, status)
    VALUES ($1, $2, 'pending')
    RETURNING id
  `;
  
  try {
    const { rows } = await pool.query(insertQuery, [
      recordType,
      JSON.stringify(recordData)
    ]);
    
    logger.info('Added record to outbox', { 
      recordId: rows[0].id, 
      type: recordType 
    });
    
    return rows[0].id;
  } catch (error) {
    logger.error('Failed to add record to outbox', { 
      type: recordType,
      error: error.message 
    });
    throw error;
  }
}

module.exports = {
  processOutbox,
  addToOutbox
};
