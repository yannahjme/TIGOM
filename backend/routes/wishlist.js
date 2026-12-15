const express = require('express');
const router = express.Router();
const dbPromise = require('../db');
const { uuidv4 } = require('../utils/uuid');

const SELECT_ITEM = `
  SELECT wishlist_id AS id, uuid, item_name AS name, price,
         strftime('%Y-%m-%dT%H:%M:%SZ', created_at) AS addedAt
  FROM wishlist`;

// READ: a user's wishlist, newest first
router.get('/:userId', async (req, res) => {
  try {
    const db = await dbPromise;
    const rows = await db.all(
      `${SELECT_ITEM} WHERE user_id = ? ORDER BY wishlist_id DESC`,
      [req.params.userId]
    );
    res.json(rows);
  } catch (err) {
    console.error('Get wishlist error:', err);
    res.status(500).json({ message: 'Could not load the wishlist.' });
  }
});

// CREATE: add an item
router.post('/:userId', async (req, res) => {
  const name = String(req.body?.name || '').trim();
  const price = Number(req.body?.price);

  if (!name || !(price > 0)) {
    return res.status(400).json({ message: 'Item name and a price above 0 are required.' });
  }

  try {
    const db = await dbPromise;
    const itemUuid = uuidv4();
    const result = await db.run(
      'INSERT INTO wishlist (uuid, user_id, item_name, price) VALUES (?, ?, ?, ?)',
      [itemUuid, req.params.userId, name, price]
    );
    const item = await db.get(`${SELECT_ITEM} WHERE wishlist_id = ?`, [result.lastID]);
    res.status(201).json(item);
  } catch (err) {
    console.error('Add wishlist error:', err);
    res.status(500).json({ message: 'Could not add the item.' });
  }
});

// DELETE: remove one of the user's items
router.delete('/:userId/:itemId', async (req, res) => {
  try {
    const db = await dbPromise;
    const result = await db.run(
      'DELETE FROM wishlist WHERE wishlist_id = ? AND user_id = ?',
      [req.params.itemId, req.params.userId]
    );
    if (!result.changes) return res.status(404).json({ message: 'Item not found.' });
    res.json({ message: 'Item deleted.' });
  } catch (err) {
    console.error('Delete wishlist error:', err);
    res.status(500).json({ message: 'Could not delete the item.' });
  }
});

module.exports = router;