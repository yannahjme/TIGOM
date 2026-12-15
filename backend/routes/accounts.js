const express = require('express');
const router = express.Router();
const dbPromise = require('../db');
const { toAmount, toUserId } = require('../lib');
const { uuidv4 } = require('../utils/uuid');

const SELECT_ACCOUNT = `
  SELECT account_id, account_id AS id, uuid, user_id, account_name, account_name AS name,
         account_type, account_type AS type, balance, created_at
  FROM accounts`;

// GET all accounts (wallets) for a user
router.get('/:userId', async (req, res) => {
  const userId = toUserId(req.params.userId);
  if (!userId) return res.status(400).json({ message: 'Invalid user ID.' });

  try {
    const db = await dbPromise;
    res.json(await db.all(`${SELECT_ACCOUNT} WHERE user_id = ? ORDER BY account_id`, [userId]));
  } catch (err) {
    console.error('Get accounts error:', err);
    res.status(500).json({ message: 'Could not load accounts.' });
  }
});

// POST create a wallet, optionally with a starting balance
router.post('/', async (req, res) => {
  const userId = toUserId(req.body.user_id ?? req.body.userId);
  const name = String(req.body.account_name ?? req.body.name ?? '').trim();
  const type = String(req.body.account_type ?? req.body.type ?? 'Cash').trim() || 'Cash';
  const balance = req.body.balance === undefined || req.body.balance === '' ? 0 : toAmount(req.body.balance);

  if (!userId || !name) {
    return res.status(400).json({ message: 'A wallet name is required.' });
  }
  if (!Number.isFinite(balance)) {
    return res.status(400).json({ message: 'Balance must be a number.' });
  }

  try {
    const db = await dbPromise;
    const user = await db.get('SELECT user_id FROM users WHERE user_id = ?', [userId]);
    if (!user) return res.status(404).json({ message: 'User not found.' });

    const accountUuid = uuidv4();
    const result = await db.run(
      'INSERT INTO accounts (uuid, user_id, account_name, account_type, balance) VALUES (?, ?, ?, ?, ?)',
      [accountUuid, userId, name, type, balance]
    );
    res.status(201).json(await db.get(`${SELECT_ACCOUNT} WHERE account_id = ?`, [result.lastID]));
  } catch (err) {
    console.error('Add account error:', err);
    res.status(500).json({ message: 'Could not create the wallet.' });
  }
});

// PUT update a wallet (only the fields sent)
router.put('/:id', async (req, res) => {
  try {
    const db = await dbPromise;
    const current = await db.get('SELECT * FROM accounts WHERE account_id = ?', [req.params.id]);
    if (!current) return res.status(404).json({ message: 'Wallet not found.' });

    const name = String(req.body.account_name ?? req.body.name ?? current.account_name).trim();
    const type = String(req.body.account_type ?? req.body.type ?? current.account_type).trim() || 'Cash';
    const balance = req.body.balance === undefined ? current.balance : toAmount(req.body.balance);

    if (!name) return res.status(400).json({ message: 'A wallet name is required.' });
    if (!Number.isFinite(balance)) return res.status(400).json({ message: 'Balance must be a number.' });

    await db.run(
      'UPDATE accounts SET account_name = ?, account_type = ?, balance = ? WHERE account_id = ?',
      [name, type, balance, current.account_id]
    );
    res.json(await db.get(`${SELECT_ACCOUNT} WHERE account_id = ?`, [current.account_id]));
  } catch (err) {
    console.error('Update account error:', err);
    res.status(500).json({ message: 'Could not update the wallet.' });
  }
});

// DELETE a wallet (its past entries stay in history, unlinked from the wallet)
router.delete('/:id', async (req, res) => {
  try {
    const db = await dbPromise;
    const result = await db.run('DELETE FROM accounts WHERE account_id = ?', [req.params.id]);
    if (!result.changes) return res.status(404).json({ message: 'Wallet not found.' });
    res.json({ message: 'Wallet deleted' });
  } catch (err) {
    console.error('Delete account error:', err);
    res.status(500).json({ message: 'Could not delete the wallet.' });
  }
});

module.exports = router;