const express = require('express');
const router = express.Router();
const dbPromise = require('../db');
const { toUserId } = require('../lib');

const SAVINGS_CATEGORY = 'Savings';

// One call that feeds the whole dashboard: wallets (-> Total balance),
// recent entries (-> spending), and the budget preferences saved in Settings.
router.get('/:userId', async (req, res) => {
  const userId = toUserId(req.params.userId);
  if (!userId) return res.status(400).json({ message: 'Invalid user ID.' });

  try {
    const db = await dbPromise;

    // Settings row is created with defaults the first time it is needed
    await db.run('INSERT OR IGNORE INTO user_settings (user_id) VALUES (?)', [userId]);
    const settings = await db.get('SELECT * FROM user_settings WHERE user_id = ?', [userId]);

    const accounts = await db.all(
      `SELECT account_id AS id, account_name AS name, account_type AS type, balance
       FROM accounts WHERE user_id = ? ORDER BY account_id`,
      [userId]
    );
    const totalBalance = accounts.reduce((sum, a) => sum + Number(a.balance || 0), 0);

    // Enough history for day / week / month tabs and the budget period
    const transactions = await db.all(
      `SELECT transaction_id AS id, type, category, amount, note,
              transaction_date AS date, created_at
       FROM transactions
       WHERE user_id = ? AND transaction_date >= date('now', 'localtime', 'start of month', '-1 month')
       ORDER BY transaction_date DESC, transaction_id DESC`,
      [userId]
    );

<<<<<<< HEAD
    const [[expenseTotals]] = await db.query(
      "SELECT COALESCE(SUM(amount), 0) AS total_spent, COUNT(*) AS expense_count FROM transactions WHERE user_id = ? AND type = 'expense'",
      [userId]
    );

    const [recentExpenses] = await db.query(
      "SELECT transaction_id AS id, type, title, category, amount, note, date, created_at FROM transactions WHERE user_id = ? AND type = 'expense' ORDER BY date DESC, transaction_id DESC LIMIT 5",
      [userId]
=======
    const totals = await db.get(
      `SELECT
         COALESCE(SUM(CASE WHEN type = 'expense' AND category <> ? THEN amount END), 0) AS total_spent,
         COALESCE(SUM(CASE WHEN type = 'income' THEN amount END), 0) AS total_income,
         COALESCE(SUM(CASE WHEN type = 'expense' AND category = ? THEN amount END), 0) AS saved,
         COUNT(*) AS entry_count
       FROM transactions WHERE user_id = ?`,
      [SAVINGS_CATEGORY, SAVINGS_CATEGORY, userId]
>>>>>>> 5f00702 (Integrate backend routes, transactions, and frontend modules)
    );

    res.json({
      accounts: accounts.map((a) => ({ ...a, balance: Number(a.balance) })),
      transactions: transactions.map((t) => ({ ...t, amount: Number(t.amount) })),
      budget: { limit: Number(settings.budget_limit), period: settings.budget_period },
      savings: { target: Number(settings.savings_target), saved: Number(totals.saved) },
      preferences: {
        budgetAlerts: Boolean(settings.budget_alerts),
        impulseReminders: Boolean(settings.impulse_reminders),
        reportReminders: Boolean(settings.report_reminders),
      },
      total_balance: Math.round(totalBalance * 100) / 100,
      wallet_count: accounts.length,
      total_spent: Number(totals.total_spent),
      total_income: Number(totals.total_income),
      expense_count: totals.entry_count,
    });
  } catch (err) {
    console.error('Dashboard error:', err);
    res.status(500).json({ message: 'Could not load the dashboard.' });
  }
});

module.exports = router;
