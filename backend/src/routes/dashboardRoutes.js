const express = require('express');
const router = express.Router();
const dashboardService = require('../services/dashboardService');

router.get('/stats', (req, res) => {
  console.log('[Route] GET /api/dashboard/stats');
  
  const result = dashboardService.getDashboardStatistics();
  
  if (!result.success) {
    return res.status(500).json({
      error: result.error,
      message: result.message,
      timestamp: new Date().toISOString()
    });
  }
  
  res.json({
    success: true,
    data: result.data,
    timestamp: new Date().toISOString()
  });
});

module.exports = router;
