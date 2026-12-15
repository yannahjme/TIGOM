const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const path = require('path');
const crypto = require('crypto');

const dbPath = path.join(__dirname, 'tigom.db');
const UUID_TABLES = ['users', 'accounts', 'wishlist', 'transactions', 'debts'];

const ensureUuidColumn = async (db, tableName) => {
  const cols = await db.all(`PRAGMA table_info(${tableName});`);
  if (!cols.some((col) => col.name === 'uuid')) {
    await db.exec(`ALTER TABLE ${tableName} ADD COLUMN uuid TEXT;`);
  }
};

const backfillAndIndexUuids = async (db, tableName) => {
  const rows = await db.all(
    `SELECT rowid FROM ${tableName} WHERE uuid IS NULL OR TRIM(uuid) = '';`
  );
  for (const row of rows) {
    await db.run(
      `UPDATE ${tableName} SET uuid = ? WHERE rowid = ?;`,
      [crypto.randomUUID(), row.rowid]
    );
  }
  await db.exec(
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_${tableName}_uuid ON ${tableName} (uuid);`
  );
};

const dbPromise = open({
  filename: dbPath,
  driver: sqlite3.Database,
}).then(async (db) => {
  await db.exec('PRAGMA foreign_keys = ON;');

  await db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      user_id INTEGER PRIMARY KEY AUTOINCREMENT,
      uuid TEXT,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      avatar_url TEXT,
      currency TEXT DEFAULT 'PHP',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS accounts (
      account_id INTEGER PRIMARY KEY AUTOINCREMENT,
      uuid TEXT,
      user_id INTEGER NOT NULL,
      account_name TEXT NOT NULL,
      account_type TEXT DEFAULT 'Cash',
      balance REAL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS expenses (
      expense_id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      account_id INTEGER,
      category TEXT NOT NULL,
      amount REAL NOT NULL,
      description TEXT,
      expense_date TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
      FOREIGN KEY (account_id) REFERENCES accounts(account_id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS wishlist (
      wishlist_id INTEGER PRIMARY KEY AUTOINCREMENT,
      uuid TEXT,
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

  // Income AND expense entries live here. Every entry also moves an account
  // balance, which is what the dashboard's "Total balance" adds up.
  await db.exec(`
    CREATE TABLE IF NOT EXISTS transactions (
      transaction_id INTEGER PRIMARY KEY AUTOINCREMENT,
      uuid TEXT,
      user_id INTEGER NOT NULL,
      account_id INTEGER,
      type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
      category TEXT NOT NULL,
      amount REAL NOT NULL CHECK (amount > 0),
      note TEXT,
      transaction_date TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
      FOREIGN KEY (account_id) REFERENCES accounts(account_id) ON DELETE SET NULL
    );
    CREATE INDEX IF NOT EXISTS idx_transactions_user_date
      ON transactions (user_id, transaction_date);

    CREATE TABLE IF NOT EXISTS debts (
      debt_id INTEGER PRIMARY KEY AUTOINCREMENT,
      uuid TEXT,
      user_id INTEGER NOT NULL,
      direction TEXT NOT NULL CHECK (direction IN ('owed_to_you', 'you_owe')),
      person TEXT NOT NULL,
      note TEXT,
      amount REAL NOT NULL CHECK (amount > 0),
      paid INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
    );
  `);

  // Ensure existing databases also get the uuid column, backfilled UUIDs, and unique indexes
  for (const table of UUID_TABLES) {
    await ensureUuidColumn(db, table);
  }

  // One-time move of rows saved by the old expenses table into transactions
  const [{ n: moved }, { n: old }] = [
    await db.get('SELECT COUNT(*) AS n FROM transactions'),
    await db.get('SELECT COUNT(*) AS n FROM expenses'),
  ];
  if (moved === 0 && old > 0) {
    await db.exec(`
      INSERT INTO transactions (user_id, account_id, type, category, amount, note, transaction_date, created_at)
      SELECT user_id, account_id, 'expense', category, amount, description,
             COALESCE(expense_date, date(created_at)), created_at
      FROM expenses WHERE amount > 0;
    `);
  }

  for (const table of UUID_TABLES) {
    await backfillAndIndexUuids(db, table);
  }

  console.log('SQLite database ready at:', dbPath);
  return db;
});

dbPromise.catch((err) => {
  console.error('SQLite initialization error:', err);
});

// Works BOTH when called directly (db.query) AND after await (const db = await dbPromise; db.query)
const queryWrapper = async (sql, params = []) => {
  const db = await dbPromise;
  const trimmed = sql.trim().toUpperCase();

  if (trimmed.startsWith('SELECT') || trimmed.startsWith('PRAGMA') || trimmed.startsWith('WITH')) {
    const rows = await db.all(sql, params);
    return [rows];
  } else {
    const result = await db.run(sql, params);
    return [{ insertId: result.lastID, affectedRows: result.changes }];
  }
};

dbPromise.query = queryWrapper;

// Run several statements as ONE all-or-nothing unit. The app shares a single
// SQLite connection, so units are queued to stop other requests slipping
// statements into the middle of a BEGIN/COMMIT.
let txQueue = Promise.resolve();
dbPromise.withTransaction = (work) => {
  const run = txQueue.then(async () => {
    const db = await dbPromise;
    await db.exec('BEGIN');
    try {
      const result = await work(db);
      await db.exec('COMMIT');
      return result;
    } catch (err) {
      await db.exec('ROLLBACK').catch(() => {});
      throw err;
    }
  });
  txQueue = run.catch(() => {});
  return run;
};

module.exports = dbPromise;