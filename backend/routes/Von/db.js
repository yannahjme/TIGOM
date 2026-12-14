// Tables used only by Von's components
const dbPromise = require('../../db');

module.exports = dbPromise.then(async (db) => {
  await db.exec(`
    CREATE TABLE IF NOT EXISTS wishlist (
      wishlist_id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      item_name TEXT NOT NULL,
      price REAL NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS user_settings (
      user_id INTEGER PRIMARY KEY,
      nickname TEXT DEFAULT '',
      school TEXT DEFAULT '',
      budget_period TEXT DEFAULT 'weekly',
      budget_limit REAL DEFAULT 1000,
      savings_target REAL DEFAULT 5000,
      budget_alerts INTEGER DEFAULT 1,
      impulse_reminders INTEGER DEFAULT 1,
      report_reminders INTEGER DEFAULT 1,
      FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
    );
  `);
  return db;
});
