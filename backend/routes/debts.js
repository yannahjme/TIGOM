const express = require('express');
const router = express.Router();
const dbPromise = require('../db');
const { toAmount, toUserId } = require('../lib');
const { uuidv4 } = require('../utils/uuid');

const SELECT_DEBT = `
  SELECT debt_id AS id, uuid, user_id, direction, person, note, amount, paid, created_at
  FROM debts`;

const toClient = (row) => ({ ...row, amount: Number(row.amount), paid: Boolean(row.paid) });

// READ: a user's debts, newest first
router.get('/:userId', async (req, res) => {
  const userId = toUserId(req.params.userId);
  if (!userId) return res.status(400).json({ message: 'Invalid user ID.' });

  try {
    const db = await dbPromise;
    const rows = await db.all(`${SELECT_DEBT} WHERE user_id = ? ORDER BY debt_id DESC`, [userId]);
    res.json({ debts: rows.map(toClient) });
  } catch (err) {
    console.error('Get debts error:', err);
    res.status(500).json({ message: 'Could not load debts.' });
  }
});

// CREATE
router.post('/', async (req, res) => {
  const userId = toUserId(req.body.user_id ?? req.body.userId);
  const person = String(req.body.person || '').trim();
  const note = String(req.body.note || '').trim();
  const amount = toAmount(req.body.amount);
  const direction = req.body.direction;

  if (!userId) return res.status(400).json({ message: 'Please log in again (missing user).' });
  if (!person || !(amount > 0) || !['owed_to_you', 'you_owe'].includes(direction)) {
    return res.status(400).json({ message: 'Name, amount and direction are required.' });
  }

  try {
    const db = await dbPromise;
    const debtUuid = uuidv4();
    const result = await db.run(
      'INSERT INTO debts (uuid, user_id, direction, person, note, amount) VALUES (?, ?, ?, ?, ?, ?)',
      [debtUuid, userId, direction, person, note || null, amount]
    );
    res.status(201).json(toClient(await db.get(`${SELECT_DEBT} WHERE debt_id = ?`, [result.lastID])));
  } catch (err) {
    console.error('Add debt error:', err);
    res.status(500).json({ message: 'Could not save the debt.' });
  }
});

// UPDATE: mark paid / unpaid
router.put('/:id', async (req, res) => {
  try {
    const db = await dbPromise;
    const result = await db.run('UPDATE debts SET paid = ? WHERE debt_id = ?', [
      req.body.paid ? 1 : 0,
      req.params.id,
    ]);
    if (!result.changes) return res.status(404).json({ message: 'Debt not found.' });
    res.json(toClient(await db.get(`${SELECT_DEBT} WHERE debt_id = ?`, [req.params.id])));
  } catch (err) {
    console.error('Update debt error:', err);
    res.status(500).json({ message: 'Could not update the debt.' });
  }
});

// DELETE
router.delete('/:id', async (req, res) => {
  try {
    const db = await dbPromise;
    const result = await db.run('DELETE FROM debts WHERE debt_id = ?', [req.params.id]);
    if (!result.changes) return res.status(404).json({ message: 'Debt not found.' });
    res.json({ message: 'Debt deleted' });
  } catch (err) {
    console.error('Delete debt error:', err);
    res.status(500).json({ message: 'Could not delete the debt.' });
  }
});

module.exports = router;