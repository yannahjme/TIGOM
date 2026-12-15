const express = require('express');
const cors = require('cors');
require('dotenv').config();
const dbPromise = require('./db');
const authRoutes = require('./routes/auth');
const profileRoutes = require('./routes/profile');
const transactionsRoutes = require('./routes/transactions');
const debtsRoutes = require('./routes/debts');
const path = require('path');
const accountsRoutes = require('./routes/accounts');
const dashboardRoutes = require('./routes/dashboard');
const wishlistRoutes = require('./routes/wishlist');
const settingsRoutes = require('./routes/settings');
const reportsRoutes = require('./routes/reports');
const transactionsRoutes = require('./routes/transactions');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.get('/api/health', async (req, res) => {
  try {
    const db = await dbPromise;
    const row = await db.get('SELECT 1 + 1 AS solution');
    res.json({ status: 'ok', db_connected: true, result: row.solution });
  } catch (err) {
    console.error('Database connection failed:', err);
    res.status(500).json({ status: 'error', message: err.message });
  }
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/transactions', transactionsRoutes);
app.use('/api/debts', debtsRoutes);
app.use('/api/accounts', accountsRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/transactions', transactionsRoutes);

// Unknown API paths answer with JSON (not an HTML error page)
app.use('/api', (req, res) => res.status(404).json({ message: 'Not found.' }));

// Bad JSON bodies and any other uncaught error
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Invalid request body.' });
  }
  console.error('Unhandled error:', err);
  res.status(500).json({ message: 'Something went wrong.' });
});

app.listen(PORT, () => {
  console.log(`TIGOM backend running on http://localhost:${PORT}`);
});