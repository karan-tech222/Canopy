const db = require('../database');

/**
 * @returns {Object} - Dashboard statistics or error
 */
function getDashboardStatistics() {
  console.log('[Service] Fetching dashboard statistics');
  
  try {
    const stats = db.getDashboardStats();
    
    const formattedStats = {
      total_calculations: stats.total_calculations || 0,
      total_allocation_processed: stats.total_allocation_processed || 0,
      total_allocated_amount: stats.total_allocated_amount || 0,
      avg_utilization_rate: stats.avg_utilization_rate || 0,
      last_calculation_date: stats.last_calculation_date,
      recent_calculations: stats.recent_calculations || []
    };
    
    return {
      success: true,
      data: formattedStats
    };
  } catch (error) {
    console.error('[Service] Failed to fetch dashboard stats:', error);
    return {
      success: false,
      error: 'Failed to retrieve dashboard statistics',
      message: error.message
    };
  }
}

module.exports = {
  getDashboardStatistics
};
