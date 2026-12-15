const express = require('express');
const router = express.Router();
const dbPromise = require('../db');

const SELECT_TRANSACTION = `
  SELECT transaction_id AS id, user_id, type, title, category, amount, note, date, created_at
  FROM transactions`;

// READ: Get all transactions (expenses + income) for a user, newest first
router.get('/:userId', async (req, res) => {
  try {
    const db = await dbPromise;
    const rows = await db.all(
      `${SELECT_TRANSACTION} WHERE user_id = ? ORDER BY date DESC, transaction_id DESC`,
      [req.params.userId]
    );
    res.json(rows);
  } catch (err) {
    console.error('Get transactions error:', err);
    res.status(500).json({ message: 'Could not load transactions.' });
  }
});

// CREATE: Add a new expense or income
router.post('/', async (req, res) => {
  const userId = Number(req.body?.user_id);
  const type = String(req.body?.type || '').toLowerCase();
  const category = String(req.body?.category || '').trim();
  const note = String(req.body?.note || '').trim();
  const title = String(req.body?.title || note || category).trim();
  const amount = Number(req.body?.amount);
  const date = String(req.body?.date || '').trim();

  if (!userId || !['expense', 'income'].includes(type) || !category || !(amount > 0) || !date) {
    return res.status(400).json({
      message: 'user_id, valid type, category, amount above 0, and date are required.',
    });
  }

  try {
    const db = await dbPromise;
    const result = await db.run(
      `INSERT INTO transactions (user_id, type, title, category, amount, note, date)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [userId, type, title, category, amount, note, date]
    );
    const created = await db.get(
      `${SELECT_TRANSACTION} WHERE transaction_id = ?`,
      [result.lastID]
    );
    res.status(201).json(created);
  } catch (err) {
    console.error('Create transaction error:', err);
    res.status(500).json({ message: 'Could not save transaction.' });
  }
});

// UPDATE: Edit an existing transaction (checks user ownership)
router.put('/:id', async (req, res) => {
  const id = Number(req.params.id);
  const userId = Number(req.body?.user_id);
  const type = String(req.body?.type || '').toLowerCase();
  const category = String(req.body?.category || '').trim();
  const note = String(req.body?.note || '').trim();
  const title = String(req.body?.title || note || category).trim();
  const amount = Number(req.body?.amount);
  const date = String(req.body?.date || '').trim();

  if (!id || !userId || !['expense', 'income'].includes(type) || !category || !(amount > 0) || !date) {
    return res.status(400).json({
      message: 'Valid id, user_id, type, category, amount above 0, and date are required.',
    });
  }

  try {
    const db = await dbPromise;
    const result = await db.run(
      `UPDATE transactions
       SET type = ?, title = ?, category = ?, amount = ?, note = ?, date = ?
       WHERE transaction_id = ? AND user_id = ?`,
      [type, title, category, amount, note, date, id, userId]
    );

    if (!result.changes) {
      return res.status(404).json({ message: 'Transaction not found.' });
    }

    const updated = await db.get(
      `${SELECT_TRANSACTION} WHERE transaction_id = ? AND user_id = ?`,
      [id, userId]
    );
    res.json(updated);
  } catch (err) {
    console.error('Update transaction error:', err);
    res.status(500).json({ message: 'Could not update transaction.' });
  }
});

// DELETE: Remove a transaction (checks user ownership)
router.delete('/:userId/:id', async (req, res) => {
  try {
    const db = await dbPromise;
    const result = await db.run(
      'DELETE FROM transactions WHERE transaction_id = ? AND user_id = ?',
      [req.params.id, req.params.userId]
    );

    if (!result.changes) {
      return res.status(404).json({ message: 'Transaction not found.' });
    }
    res.json({ message: 'Transaction deleted.' });
  } catch (err) {
    console.error('Delete transaction error:', err);
    res.status(500).json({ message: 'Could not delete transaction.' });
  }
});

module.exports = router;
