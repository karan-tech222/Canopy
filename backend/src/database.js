const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'data', 'history.db');

const db = new Database(DB_PATH);

db.pragma('foreign_keys = ON');
db.pragma('journal_mode = WAL');

function initializeDatabase() {
  const createTableSQL = `
    CREATE TABLE IF NOT EXISTS allocation_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      allocation_amount REAL NOT NULL,
      total_allocated REAL NOT NULL,
      investor_count INTEGER NOT NULL,
      utilization_rate REAL NOT NULL,
      input_data TEXT NOT NULL,
      result_data TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      notes TEXT
    )
  `;
  
  db.exec(createTableSQL);
  
  db.exec('CREATE INDEX IF NOT EXISTS idx_created_at ON allocation_history(created_at DESC)');
  
  console.log('Database initialized successfully');
}

/**
 * @param {Object} data - Allocation data
 * @param {number} data.allocation_amount - Total allocation amount
 * @param {Object} data.input - Input data
 * @param {Object} data.result - Result data
 * @param {string} data.notes - Optional notes
 * @returns {number} - ID of inserted record
 */
function saveResult(data) {
  const { allocation_amount, input, result, notes = '' } = data;
  
  const totalAllocated = Object.values(result).reduce((sum, val) => sum + val, 0);
  const investorCount = Object.keys(result).length;
  const utilizationRate = (totalAllocated / allocation_amount) * 100;
  
  const insertSQL = `
    INSERT INTO allocation_history (
      allocation_amount,
      total_allocated,
      investor_count,
      utilization_rate,
      input_data,
      result_data,
      notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
  `;
  
  const stmt = db.prepare(insertSQL);
  const info = stmt.run(
    allocation_amount,
    totalAllocated,
    investorCount,
    utilizationRate,
    JSON.stringify(input),
    JSON.stringify(result),
    notes
  );
  
  console.log(`Saved result with ID: ${info.lastInsertRowid}`);
  return info.lastInsertRowid;
}

/**
 * @param {number} limit - Maximum number of records to return (default: 100)
 * @param {number} offset - Offset for pagination (default: 0)
 * @returns {Array} - Array of history records
 */
function getAllHistory(limit = 100, offset = 0) {
  const selectSQL = `
    SELECT 
      id,
      allocation_amount,
      total_allocated,
      investor_count,
      utilization_rate,
      input_data,
      result_data,
      created_at,
      notes
    FROM allocation_history
    ORDER BY created_at DESC
    LIMIT ? OFFSET ?
  `;
  
  const stmt = db.prepare(selectSQL);
  const rows = stmt.all(limit, offset);
  
  // Parse JSON fields
  return rows.map(row => ({
    ...row,
    input_data: JSON.parse(row.input_data),
    result_data: JSON.parse(row.result_data)
  }));
}

/**
 * @param {number} id - Record ID
 * @returns {Object|null} - History record or null if not found
 */
function getHistoryById(id) {
  const selectSQL = `
    SELECT 
      id,
      allocation_amount,
      total_allocated,
      investor_count,
      utilization_rate,
      input_data,
      result_data,
      created_at,
      notes
    FROM allocation_history
    WHERE id = ?
  `;
  
  const stmt = db.prepare(selectSQL);
  const row = stmt.get(id);
  
  if (!row) return null;
  
  return {
    ...row,
    input_data: JSON.parse(row.input_data),
    result_data: JSON.parse(row.result_data)
  };
}

/**
 * @param {number} id - Record ID
 * @returns {boolean} - True if deleted, false if not found
 */
function deleteHistory(id) {
  const deleteSQL = 'DELETE FROM allocation_history WHERE id = ?';
  const stmt = db.prepare(deleteSQL);
  const info = stmt.run(id);
  
  console.log(`Deleted ${info.changes} record(s) with ID: ${id}`);
  return info.changes > 0;
}

/**
 * @returns {Object} - Dashboard statistics
 */
function getDashboardStats() {
  const statsSQL = `
    SELECT 
      COUNT(*) as total_calculations,
      SUM(allocation_amount) as total_allocation_processed,
      SUM(total_allocated) as total_allocated_amount,
      AVG(utilization_rate) as avg_utilization_rate,
      MAX(created_at) as last_calculation_date
    FROM allocation_history
  `;
  
  const recentSQL = `
    SELECT 
      id,
      allocation_amount,
      investor_count,
      utilization_rate,
      created_at
    FROM allocation_history
    ORDER BY created_at DESC
    LIMIT 5
  `;
  
  const stats = db.prepare(statsSQL).get();
  const recent = db.prepare(recentSQL).all();
  
  return {
    ...stats,
    recent_calculations: recent
  };
}

/**
 * @returns {number} - Total count
 */
function getHistoryCount() {
  const countSQL = 'SELECT COUNT(*) as count FROM allocation_history';
  const result = db.prepare(countSQL).get();
  return result.count;
}

function closeDatabase() {
  db.close();
  console.log('Database connection closed');
}

initializeDatabase();

module.exports = {
  saveResult,
  getAllHistory,
  getHistoryById,
  deleteHistory,
  getDashboardStats,
  getHistoryCount,
  closeDatabase
};
