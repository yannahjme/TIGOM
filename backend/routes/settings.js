const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const dbPromise = require('../db');

const toClient = (row) => ({
  nickname: row.nickname,
  school: row.school,
  budgetPeriod: row.budget_period,
  budgetLimit: row.budget_limit ?? '',
  savingsTarget: row.savings_target ?? '',
  monthlyAllowance: row.monthly_allowance ?? '',
  monthStartDay: row.month_start_day || '1st',
  budgetAlerts: Boolean(row.budget_alerts),
  impulseReminders: Boolean(row.impulse_reminders),
  reportReminders: Boolean(row.report_reminders),
});

// Get the user's settings row, creating it with defaults the first time
const findSettings = async (db, userId) => {
  await db.run('INSERT OR IGNORE INTO user_settings (user_id, budget_limit, savings_target) VALUES (?, NULL, NULL)', [userId]);
  return db.get('SELECT * FROM user_settings WHERE user_id = ?', [userId]);
};

router.get('/:userId', async (req, res) => {
  try {
    const db = await dbPromise;
    res.json(toClient(await findSettings(db, req.params.userId)));
  } catch (err) {
    console.error('Get settings error:', err);
    res.status(500).json({ message: 'Could not load settings.' });
  }
});

// UPDATE: profile, budget and notification preferences (only the fields sent)
router.put('/:userId', async (req, res) => {
  try {
    const db = await dbPromise;
    const current = toClient(await findSettings(db, req.params.userId));
    const next = { ...current, ...req.body };
    // A blank field is stored as NULL, not as 0 or a default amount
    const toAmount = (v) => (v === '' || v == null ? null : Number(v));
    const limit = toAmount(next.budgetLimit);
    const target = toAmount(next.savingsTarget);
    const allowance = toAmount(next.monthlyAllowance);
    const isValid = (n) => n === null || n >= 0;

    if (!['weekly', 'monthly'].includes(next.budgetPeriod) || ![limit, target, allowance].every(isValid)) {
      return res.status(400).json({ message: 'Please check your budget values.' });
    }

    await db.run(
      `UPDATE user_settings SET nickname = ?, school = ?, budget_period = ?,
         budget_limit = ?, savings_target = ?, monthly_allowance = ?,
         month_start_day = ?, budget_alerts = ?,
         impulse_reminders = ?, report_reminders = ?
       WHERE user_id = ?`,
      [
        String(next.nickname || '').trim(),
        String(next.school || '').trim(),
        next.budgetPeriod,
        limit,
        target,
        allowance,
        next.monthStartDay === '15th' ? '15th' : '1st',
        next.budgetAlerts ? 1 : 0,
        next.impulseReminders ? 1 : 0,
        next.reportReminders ? 1 : 0,
        req.params.userId,
      ]
    );
    res.json(toClient(await findSettings(db, req.params.userId)));
  } catch (err) {
    console.error('Update settings error:', err);
    res.status(500).json({ message: 'Could not save settings.' });
  }
});

// SECURITY: change password after checking the current one
router.put('/:userId/password', async (req, res) => {
  const currentPassword = String(req.body?.currentPassword || '');
  const newPassword = String(req.body?.newPassword || '');

  if (newPassword.length < 6) {
    return res.status(400).json({ message: 'New password must be at least 6 characters.' });
  }

  try {
    const db = await dbPromise;
    const user = await db.get('SELECT password_hash FROM users WHERE user_id = ?', [req.params.userId]);

    if (!user || !(await bcrypt.compare(currentPassword, user.password_hash))) {
      return res.status(401).json({ message: 'Current password is incorrect.' });
    }

    await db.run('UPDATE users SET password_hash = ? WHERE user_id = ?', [
      await bcrypt.hash(newPassword, 10),
      req.params.userId,
    ]);
    res.json({ message: 'Password changed.' });
  } catch (err) {
    console.error('Change password error:', err);
    res.status(500).json({ message: 'Could not change the password.' });
  }
});

module.exports = router;
