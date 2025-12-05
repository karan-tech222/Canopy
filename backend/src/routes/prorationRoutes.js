const express = require('express');
const router = express.Router();
const prorationService = require('../services/prorationService');

router.post('/', (req, res) => {
  console.log('[Route] POST /api/prorate');
  
  const input = req.body;
  const notes = req.body.notes || '';
  
  const result = prorationService.processProration(input, notes);
  
  if (!result.success) {
    return res.status(400).json({
      error: result.error,
      timestamp: new Date().toISOString()
    });
  }
  
  res.json({
    success: true,
    data: result.data,
    historyId: result.historyId,
    warning: result.warning,
    timestamp: new Date().toISOString()
  });
});

module.exports = router;
