const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const dbPromise = require('../db');
const { uuidv4 } = require('../utils/uuid');

// Store short-lived reset tokens in memory (15 mins) so no SQLite schema change is required
const resetTokens = new Map();

// REGISTER / SIGNUP
const handleRegister = async (req, res) => {
  const full_name = (req.body.full_name || req.body.fullname || '').trim();
  const email = (req.body.email || '').trim().toLowerCase();
  const password = req.body.password || '';

  if (!full_name || !email || !password) {
    return res.status(400).json({
      error: 'full_name, email, and password are required',
      message: 'Please fill in all required fields.',
    });
  }

  try {
    const db = await dbPromise;

    const existing = await db.get('SELECT user_id FROM users WHERE email = ?', [email]);
    if (existing) {
      return res.status(409).json({
        error: 'Email is already registered',
        message: 'Email is already registered.',
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const userUuid = uuidv4();

    const result = await db.run(
      'INSERT INTO users (uuid, full_name, email, password_hash) VALUES (?, ?, ?, ?)',
      [userUuid, full_name, email, hashedPassword]
    );

    res.status(201).json({
      message: 'User registered successfully',
      user: {
        id: result.lastID,
        user_id: result.lastID,
        uuid: userUuid,
        full_name,
        fullname: full_name,
        email,
      },
    });
  } catch (err) {
    console.error('Signup error:', err);
    res.status(500).json({ error: err.message, message: err.message });
  }
};

router.post('/register', handleRegister);
router.post('/signup', handleRegister);

// LOGIN
router.post('/login', async (req, res) => {
  const email = (req.body.email || '').trim().toLowerCase();
  const password = req.body.password || '';

  if (!email || !password) {
    return res.status(400).json({
      error: 'email and password are required',
      message: 'Email and password are required.',
    });
  }

  try {
    const db = await dbPromise;

    const user = await db.get(
      'SELECT user_id, uuid, full_name, email, password_hash, avatar_url, currency FROM users WHERE email = ?',
      [email]
    );

    if (!user) {
      return res.status(401).json({
        error: 'Invalid email or password',
        message: 'Invalid email or password.',
      });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({
        error: 'Invalid email or password',
        message: 'Invalid email or password.',
      });
    }

    res.json({
      message: 'Login successful',
      user: {
        id: user.user_id,
        user_id: user.user_id,
        uuid: user.uuid,
        full_name: user.full_name,
        fullname: user.full_name,
        email: user.email,
        avatar_url: user.avatar_url,
        currency: user.currency,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: err.message, message: err.message });
  }
});

// FORGOT PASSWORD: Verify email & generate a 15-minute reset token
// (/request-password-reset is the name the older "password reset" page calls)
router.post(['/forgot-password', '/request-password-reset'], async (req, res) => {
  const email = (req.body.email || '').trim().toLowerCase();

  if (!email) {
    return res.status(400).json({
      error: 'email is required',
      message: 'Please enter your email address.',
    });
  }

  try {
    const db = await dbPromise;
    const user = await db.get('SELECT user_id, email FROM users WHERE email = ?', [email]);

    if (!user) {
      return res.status(404).json({
        error: 'Account not found',
        message: 'No account found with that email address.',
      });
    }

    const token = crypto.randomBytes(3).toString('hex').toUpperCase();
    resetTokens.set(email, {
      token,
      expiresAt: Date.now() + 15 * 60 * 1000,
    });

    res.json({
      message: 'Reset code generated. Enter it below along with your new password.',
      email,
      resetToken: token,
    });
  } catch (err) {
    console.error('Forgot password error:', err);
    res.status(500).json({ error: err.message, message: err.message });
  }
});

// RESET PASSWORD: Update password_hash in SQLite
router.post(['/reset-password', '/confirm-password-reset'], async (req, res) => {
  const email = (req.body.email || '').trim().toLowerCase();
  const resetToken = (req.body.resetToken || req.body.token || req.body.code || '').trim().toUpperCase();
  const newPassword = req.body.newPassword || req.body.password || '';

  if (!email || !newPassword) {
    return res.status(400).json({
      error: 'email and newPassword are required',
      message: 'Email and new password are required.',
    });
  }

  if (newPassword.length < 6) {
    return res.status(400).json({
      error: 'Password too short',
      message: 'New password must be at least 6 characters.',
    });
  }

  try {
    const entry = resetTokens.get(email);
    if (!entry || Date.now() > entry.expiresAt) {
      return res.status(400).json({
        error: 'Invalid or expired reset code',
        message: 'Reset code is missing or expired. Request a new one first.',
      });
    }

    if (resetToken && resetToken !== entry.token) {
      return res.status(400).json({
        error: 'Invalid reset code',
        message: 'Reset code does not match.',
      });
    }

    const db = await dbPromise;
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    const result = await db.run(
      'UPDATE users SET password_hash = ? WHERE email = ?',
      [hashedPassword, email]
    );

    if (!result || result.changes === 0) {
      return res.status(404).json({
        error: 'User not found',
        message: 'User not found.',
      });
    }

    resetTokens.delete(email);

    res.json({
      message: 'Password updated successfully. You can now log in.',
    });
  } catch (err) {
    console.error('Reset password error:', err);
    res.status(500).json({ error: err.message, message: err.message });
  }
});

module.exports = router;