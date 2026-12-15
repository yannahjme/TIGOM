const express = require('express');
const router = express.Router();
const dbPromise = require('../db');

// READ: expenses used by Analytics and the weekly/monthly reports
router.get('/:userId', async (req, res) => {
  try {
    const db = await dbPromise;
    const rows = await db.all(
<<<<<<< HEAD
      `SELECT transaction_id AS id, category, amount, date
       FROM transactions
       WHERE user_id = ? AND type = 'expense' AND date IS NOT NULL
       ORDER BY date DESC, transaction_id DESC`,
=======
      `SELECT transaction_id AS id, category, amount, transaction_date AS date
       FROM transactions
       WHERE user_id = ? AND type = 'expense' AND category <> 'Savings'
       ORDER BY transaction_date DESC`,
>>>>>>> 5f00702 (Integrate backend routes, transactions, and frontend modules)
      [req.params.userId]
    );
    res.json(rows);
  } catch (err) {
    console.error('Get report error:', err);
    res.status(500).json({ message: 'Could not load your expenses.' });
  }
});

module.exports = router;