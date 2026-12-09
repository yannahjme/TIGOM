const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const dbPromise = require('../db');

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

    const result = await db.run(
      'INSERT INTO users (full_name, email, password_hash) VALUES (?, ?, ?)',
      [full_name, email, hashedPassword]
    );

    res.status(201).json({
      message: 'User registered successfully',
      user: {
        id: result.lastID,
        user_id: result.lastID,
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
      'SELECT user_id, full_name, email, password_hash, avatar_url, currency FROM users WHERE email = ?',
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

module.exports = router;