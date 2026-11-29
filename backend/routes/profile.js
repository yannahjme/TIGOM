const express = require('express');
const router = express.Router();
const db = require('../db');

// GET PROFILE: Load user profile + summary figures
router.get('/:userId', async (req, res) => {
  const userId = Number(req.params.userId);

  if (!userId) {
    return res.status(400).json({ error: 'Invalid userId', message: 'Invalid user ID.' });
  }

  try {
    const [users] = await db.query(
      'SELECT user_id, full_name, email, avatar_url, currency, created_at FROM users WHERE user_id = ?',
      [userId]
    );

    if (users.length === 0) {
      return res.status(404).json({ error: 'User not found', message: 'User not found.' });
    }

    const [[expenseSummary]] = await db.query(
      'SELECT COALESCE(SUM(amount), 0) AS total_expenses FROM expenses WHERE user_id = ?',
      [userId]
    );

    const [[accountSummary]] = await db.query(
      'SELECT COALESCE(SUM(balance), 0) AS total_balance FROM accounts WHERE user_id = ?',
      [userId]
    );

    const u = users[0];

    res.json({
      user: {
        id: u.user_id,
        user_id: u.user_id,
        full_name: u.full_name,
        fullname: u.full_name,
        email: u.email,
        avatar_url: u.avatar_url,
        currency: u.currency,
        created_at: u.created_at
      },
      stats: {
        totalExpenses: Number(expenseSummary.total_expenses) || 0,
        totalBalance: Number(accountSummary.total_balance) || 0
      }
    });
  } catch (err) {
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
      message: 'Full name and email are required.'
    });
  }

  try {
    const [result] = await db.query(
      'UPDATE users SET full_name = ?, email = ?, currency = ? WHERE user_id = ?',
      [full_name, email, currency, userId]
    );

    if (result.affectedRows === 0) {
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
        currency
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message, message: err.message });
  }
});

module.exports = router;