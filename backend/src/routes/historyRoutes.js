const express = require('express');
const router = express.Router();
const historyService = require('../services/historyService');

router.get('/', (req, res) => {
  console.log('[Route] GET /api/history');
  
  const limit = parseInt(req.query.limit) || 100;
  const offset = parseInt(req.query.offset) || 0;
  
  const result = historyService.getHistory(limit, offset);
  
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
    total: result.pagination.total,
    limit: result.pagination.limit,
    offset: result.pagination.offset,
    hasMore: result.pagination.hasMore,
    timestamp: new Date().toISOString()
  });
});

router.get('/:id', (req, res) => {
  console.log(`[Route] GET /api/history/${req.params.id}`);
  
  const id = parseInt(req.params.id);
  const result = historyService.getHistoryById(id);
  
  if (!result.success) {
    const statusCode = result.notFound ? 404 : 500;
    return res.status(statusCode).json({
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

router.delete('/:id', (req, res) => {
  console.log(`[Route] DELETE /api/history/${req.params.id}`);
  
  const id = parseInt(req.params.id);
  const result = historyService.deleteHistoryRecord(id);
  
  if (!result.success) {
    const statusCode = result.notFound ? 404 : 500;
    return res.status(statusCode).json({
      error: result.error,
      message: result.message,
      timestamp: new Date().toISOString()
    });
  }
  
  res.json({
    success: true,
    message: result.message,
    timestamp: new Date().toISOString()
  });
});

module.exports = router;
