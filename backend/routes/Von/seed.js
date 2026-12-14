// Demo data so the pages have something to show. Run: node routes/Von/seed.js
const bcrypt = require('bcryptjs');
const dbReady = require('./db');

const EMAIL = 'demo@tigom.test';
const PASSWORD = 'demo123';

const daysAgo = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  const pad = (x) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

(async () => {
  const db = await dbReady;

  // Start the demo account fresh (only this account is removed)
  await db.run('DELETE FROM users WHERE email = ?', [EMAIL]);
  const { lastID: userId } = await db.run(
    'INSERT INTO users (full_name, email, password_hash) VALUES (?, ?, ?)',
    ['Demo User', EMAIL, await bcrypt.hash(PASSWORD, 10)]
  );

  const expenses = [
    ['Food', 120, 0], ['Transport', 60, 1], ['Food', 250, 2], ['School', 400, 4],
    ['Load', 100, 6], ['Food', 180, 9], ['Transport', 75, 12],
    ['School', 350, 35], ['Food', 500, 40],
  ];
  for (const [category, amount, ago] of expenses) {
    await db.run(
      'INSERT INTO expenses (user_id, category, amount, expense_date) VALUES (?, ?, ?, ?)',
      [userId, category, amount, daysAgo(ago)]
    );
  }

  // One new item (still waiting) and one older item (waiting period done)
  await db.run('INSERT INTO wishlist (user_id, item_name, price) VALUES (?, ?, ?)', [userId, 'Headphones', 1500]);
  await db.run(
    "INSERT INTO wishlist (user_id, item_name, price, created_at) VALUES (?, ?, ?, datetime('now', '-5 days'))",
    [userId, 'Backpack', 850]
  );

  console.log(`Demo ready. Log in with ${EMAIL} / ${PASSWORD}`);
  await db.close();
})().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
