const { prorate } = require('../proration');
const db = require('../database');

/**
 * @param {Object} input - Proration input data
 * @param {string} notes - Optional notes for the calculation
 * @returns {Object} - Result with success flag, data, and optional error
 */
function processProration(input, notes = '') {
  console.log('[Service] Processing proration calculation');
  
  const result = prorate(input);
  
  if (result.error) {
    console.error('[Service] Proration failed:', result.error);
    return {
      success: false,
      error: result.error
    };
  }
  
  try {
    const historyId = db.saveResult({
      allocation_amount: input.allocation_amount,
      input: input,
      result: result,
      notes: notes
    });
    console.log(`[Service] Saved to history with ID: ${historyId}`);
    
    return {
      success: true,
      data: result,
      historyId: historyId
    };
  } catch (dbError) {
    console.error('[Service] Failed to save history:', dbError.message);

    return {
      success: true,
      data: result,
      warning: 'Result calculated but not saved to history'
    };
  }
}

module.exports = {
  processProration
};
