const express = require('express');
const router = express.Router();
const dbPromise = require('../db');
<<<<<<< HEAD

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
=======
const { toDateOnly, toAmount, toUserId } = require('../lib');

const SELECT_TX = `
  SELECT transaction_id AS id, user_id, account_id, type, category, amount, note,
         COALESCE(NULLIF(note, ''), category) AS title,
         transaction_date AS date, created_at
  FROM transactions`;

// income adds to the wallet, an expense takes away from it
const effect = (type, amount) => (type === 'income' ? amount : -amount);

// The wallet an entry belongs to: the one asked for, else the user's first
// wallet, else a fresh "Cash" wallet so a new user can start right away.
const resolveAccount = async (db, userId, accountId) => {
  if (accountId) {
    const own = await db.get(
      'SELECT account_id FROM accounts WHERE account_id = ? AND user_id = ?',
      [accountId, userId]
    );
    return own ? own.account_id : null;
  }
  const first = await db.get(
    'SELECT account_id FROM accounts WHERE user_id = ? ORDER BY account_id LIMIT 1',
    [userId]
  );
  if (first) return first.account_id;
  const created = await db.run(
    "INSERT INTO accounts (user_id, account_name, account_type, balance) VALUES (?, 'Cash', 'Cash', 0)",
    [userId]
  );
  return created.lastID;
};

const adjustBalance = (db, accountId, delta) =>
  accountId
    ? db.run('UPDATE accounts SET balance = ROUND(balance + ?, 2) WHERE account_id = ?', [delta, accountId])
    : null;

// Check the fields of a new/edited entry; returns { error } or { value }
const validate = (body) => {
  const type = String(body.type || '').toLowerCase();
  const amount = toAmount(body.amount);
  const category = String(body.category || '').trim();
  const date = toDateOnly(body.date);
  const note = String(body.note ?? body.title ?? body.description ?? '').trim();

  if (!['income', 'expense'].includes(type)) return { error: 'Type must be income or expense.' };
  if (!(amount > 0)) return { error: 'Please enter an amount greater than 0.' };
  if (!category) return { error: 'Please choose a category.' };
  if (!date) return { error: 'Please enter a valid date.' };
  return { value: { type, amount, category, date, note } };
};

// READ: all entries for a user, newest first
router.get('/:userId', async (req, res) => {
  const userId = toUserId(req.params.userId);
  if (!userId) return res.status(400).json({ message: 'Invalid user ID.' });

  try {
    const db = await dbPromise;
    const rows = await db.all(
      `${SELECT_TX} WHERE user_id = ? ORDER BY transaction_date DESC, transaction_id DESC`,
      [userId]
>>>>>>> 5f00702 (Integrate backend routes, transactions, and frontend modules)
    );
    res.json(rows);
  } catch (err) {
    console.error('Get transactions error:', err);
    res.status(500).json({ message: 'Could not load transactions.' });
  }
});

<<<<<<< HEAD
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
=======
// CREATE: save an entry and move the wallet balance in the same step
router.post('/', async (req, res) => {
  const userId = toUserId(req.body.user_id ?? req.body.userId);
  if (!userId) return res.status(400).json({ message: 'Please log in again (missing user).' });

  const { error, value } = validate(req.body);
  if (error) return res.status(400).json({ message: error });

  try {
    const saved = await dbPromise.withTransaction(async (db) => {
      const user = await db.get('SELECT user_id FROM users WHERE user_id = ?', [userId]);
      if (!user) return { status: 404, message: 'User not found.' };

      const accountId = await resolveAccount(db, userId, Number(req.body.account_id) || null);
      if (!accountId) return { status: 400, message: 'That account does not belong to you.' };

      const result = await db.run(
        `INSERT INTO transactions (user_id, account_id, type, category, amount, note, transaction_date)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [userId, accountId, value.type, value.category, value.amount, value.note || null, value.date]
      );
      await adjustBalance(db, accountId, effect(value.type, value.amount));

      return {
        transaction: await db.get(`${SELECT_TX} WHERE transaction_id = ?`, [result.lastID]),
        account: await db.get(
          'SELECT account_id AS id, account_name AS name, balance FROM accounts WHERE account_id = ?',
          [accountId]
        ),
        total_balance: (
          await db.get('SELECT COALESCE(SUM(balance), 0) AS t FROM accounts WHERE user_id = ?', [userId])
        ).t,
      };
    });

    if (saved.status) return res.status(saved.status).json({ message: saved.message });
    res.status(201).json({ message: 'Entry saved', ...saved });
  } catch (err) {
    console.error('Add transaction error:', err);
    res.status(500).json({ message: 'Could not save the entry.' });
  }
});

// UPDATE: undo the old balance effect, then apply the edited one
router.put('/:id', async (req, res) => {
  const { error, value } = validate(req.body);
  if (error) return res.status(400).json({ message: error });

  try {
    const result = await dbPromise.withTransaction(async (db) => {
      const old = await db.get('SELECT * FROM transactions WHERE transaction_id = ?', [req.params.id]);
      const userId = toUserId(req.body.user_id ?? req.body.userId);
      if (!old || (userId && old.user_id !== userId)) return { status: 404 };

      let accountId = old.account_id;
      if (req.body.account_id && Number(req.body.account_id) !== old.account_id) {
        accountId = await resolveAccount(db, old.user_id, Number(req.body.account_id));
        if (!accountId) return { status: 400, message: 'That account does not belong to you.' };
      } else if (!accountId) {
        accountId = await resolveAccount(db, old.user_id, null);
      }

      await adjustBalance(db, old.account_id, -effect(old.type, old.amount));
      await adjustBalance(db, accountId, effect(value.type, value.amount));
      await db.run(
        `UPDATE transactions SET account_id = ?, type = ?, category = ?, amount = ?,
           note = ?, transaction_date = ? WHERE transaction_id = ?`,
        [accountId, value.type, value.category, value.amount, value.note || null, value.date, old.transaction_id]
      );
      return { transaction: await db.get(`${SELECT_TX} WHERE transaction_id = ?`, [old.transaction_id]) };
    });

    if (result.status) return res.status(result.status).json({ message: result.message || 'Entry not found.' });
    res.json({ message: 'Entry updated', ...result });
  } catch (err) {
    console.error('Update transaction error:', err);
    res.status(500).json({ message: 'Could not update the entry.' });
  }
});

// DELETE: remove an entry and give its amount back to the wallet
router.delete('/:id', async (req, res) => {
  try {
    const found = await dbPromise.withTransaction(async (db) => {
      const old = await db.get('SELECT * FROM transactions WHERE transaction_id = ?', [req.params.id]);
      const userId = toUserId(req.query.user_id ?? req.body?.user_id);
      if (!old || (userId && old.user_id !== userId)) return false;

      await adjustBalance(db, old.account_id, -effect(old.type, old.amount));
      await db.run('DELETE FROM transactions WHERE transaction_id = ?', [old.transaction_id]);
      return true;
    });

    if (!found) return res.status(404).json({ message: 'Entry not found.' });
    res.json({ message: 'Entry deleted' });
  } catch (err) {
    console.error('Delete transaction error:', err);
    res.status(500).json({ message: 'Could not delete the entry.' });
>>>>>>> 5f00702 (Integrate backend routes, transactions, and frontend modules)
  }
});

module.exports = router;
