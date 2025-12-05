
const db = require('../database');

/**
 * @param {number} limit - Maximum records to return
 * @param {number} offset - Pagination offset
 * @returns {Object} - History data with pagination info
 */
function getHistory(limit = 100, offset = 0) {
  console.log(`[Service] Fetching history (limit: ${limit}, offset: ${offset})`);
  
  try {
    const history = db.getAllHistory(limit, offset);
    const total = db.getHistoryCount();
    
    return {
      success: true,
      data: history,
      pagination: {
        total: total,
        limit: limit,
        offset: offset,
        hasMore: (offset + limit) < total
      }
    };
  } catch (error) {
    console.error('[Service] Failed to fetch history:', error);
    return {
      success: false,
      error: 'Failed to retrieve history',
      message: error.message
    };
  }
}

/**
 * @param {number} id - History record ID
 * @returns {Object} - History record or error
 */
function getHistoryById(id) {
  console.log(`[Service] Fetching history record ID: ${id}`);
  
  try {
    const record = db.getHistoryById(id);
    
    if (!record) {
      return {
        success: false,
        error: 'History record not found',
        notFound: true
      };
    }
    
    return {
      success: true,
      data: record
    };
  } catch (error) {
    console.error('[Service] Failed to fetch history record:', error);
    return {
      success: false,
      error: 'Failed to retrieve history',
      message: error.message
    };
  }
}

/**
 * @param {number} id - History record ID to delete
 * @returns {Object} - Success status or error
 */
function deleteHistoryRecord(id) {
  console.log(`[Service] Deleting history record ID: ${id}`);
  
  try {
    const deleted = db.deleteHistory(id);
    
    if (!deleted) {
      return {
        success: false,
        error: 'History record not found',
        notFound: true
      };
    }
    
    return {
      success: true,
      message: 'History record deleted successfully'
    };
  } catch (error) {
    console.error('[Service] Failed to delete history:', error);
    return {
      success: false,
      error: 'Failed to delete history',
      message: error.message
    };
  }
}

module.exports = {
  getHistory,
  getHistoryById,
  deleteHistoryRecord
};
