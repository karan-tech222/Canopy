const express = require('express');
const cors = require('cors');

const prorationRoutes = require('./routes/prorationRoutes');
const historyRoutes = require('./routes/historyRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.use((req, res, next) => {
  const start = Date.now();
  
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path} - ${res.statusCode} (${duration}ms)`);
  });
  
  next();
});

app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    version: '2.0.0'
  });
});

app.use('/api/prorate', prorationRoutes);
app.use('/api/history', historyRoutes);
app.use('/api/dashboard', dashboardRoutes);

app.use((err, req, res, next) => {
  console.error('[ERROR] Unhandled error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined,
    timestamp: new Date().toISOString()
  });
});

app.use((req, res) => {
  res.status(404).json({
    error: 'Endpoint not found',
    path: req.path,
    timestamp: new Date().toISOString()
  });
});

app.listen(PORT, () => {
  console.log('='.repeat(60));
  console.log(`Allocation Proration API Server`);
  console.log(`Running on http://localhost:${PORT}`);
  console.log(`Started at ${new Date().toISOString()}`);
  console.log('='.repeat(60));
  console.log('\nAvailable endpoints:');
  console.log(`  GET    /api/health          - Health check`);
  console.log(`  POST   /api/prorate         - Calculate proration`);
  console.log(`  GET    /api/history         - Get all history`);
  console.log(`  GET    /api/history/:id     - Get history by ID`);
  console.log(`  DELETE /api/history/:id     - Delete history`);
  console.log(`  GET    /api/dashboard/stats - Get dashboard stats`);
  console.log('='.repeat(60));
});

module.exports = app;
