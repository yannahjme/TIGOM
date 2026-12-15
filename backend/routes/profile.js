const express = require('express');
const router = express.Router();
const dbPromise = require('../db');

// GET PROFILE: Load user profile + summary figures
router.get('/:userId', async (req, res) => {
  const userId = Number(req.params.userId);

  if (!userId) {
    return res.status(400).json({ error: 'Invalid userId', message: 'Invalid user ID.' });
  }

  try {
    const db = await dbPromise;

    const user = await db.get(
      'SELECT user_id, full_name, email, avatar_url, currency, created_at FROM users WHERE user_id = ?',
      [userId]
    );

    if (!user) {
      return res.status(404).json({ error: 'User not found', message: 'User not found.' });
    }

    const expenseSummary = await db.get(
<<<<<<< HEAD
      "SELECT COALESCE(SUM(amount), 0) AS total_expenses FROM transactions WHERE user_id = ? AND type = 'expense'",
=======
      `SELECT COALESCE(SUM(amount), 0) AS total_expenses
       FROM transactions WHERE user_id = ? AND type = 'expense' AND category <> 'Savings'`,
>>>>>>> 5f00702 (Integrate backend routes, transactions, and frontend modules)
      [userId]
    );

    const accountSummary = await db.get(
      'SELECT COALESCE(SUM(balance), 0) AS total_balance FROM accounts WHERE user_id = ?',
      [userId]
    );

    res.json({
      user: {
        id: user.user_id,
        user_id: user.user_id,
        full_name: user.full_name,
        fullname: user.full_name,
        email: user.email,
        avatar_url: user.avatar_url,
        currency: user.currency,
        created_at: user.created_at,
      },
      stats: {
        totalExpenses: Number(expenseSummary?.total_expenses) || 0,
        totalBalance: Number(accountSummary?.total_balance) || 0,
      },
    });
  } catch (err) {
    console.error('Get profile error:', err);
    res.status(500).json({ error: err.message, message: err.message });
  }
});

// UPDATE PROFILE: Save edits from Profile.jsx
router.put('/:userId', async (req, res) => {
  const userId = Number(req.params.userId);
  const full_name = (req.body.full_name || req.body.fullname || '').trim();
  const email = (req.body.email || '').trim().toLowerCase();
  const currency = (req.body.currency || 'PHP').trim();

  if (!userId || !full_name || !email) {
    return res.status(400).json({
      error: 'userId, full_name, and email are required',
      message: 'Full name and email are required.',
    });
  }

  try {
    const db = await dbPromise;

    const result = await db.run(
      'UPDATE users SET full_name = ?, email = ?, currency = ? WHERE user_id = ?',
      [full_name, email, currency, userId]
    );

    if (!result || result.changes === 0) {
      return res.status(404).json({ error: 'User not found', message: 'User not found.' });
    }

    res.json({
      message: 'Profile updated successfully',
      user: {
        id: userId,
        user_id: userId,
        full_name,
        fullname: full_name,
        email,
        currency,
      },
    });
  } catch (err) {
    console.error('Update profile error:', err);
    res.status(500).json({ error: err.message, message: err.message });
  }
});

module.exports = router;