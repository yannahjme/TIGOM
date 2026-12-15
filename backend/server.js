const express = require('express');
const cors = require('cors');
require('dotenv').config();
const dbPromise = require('./db');
const authRoutes = require('./routes/auth');
const profileRoutes = require('./routes/profile');
const expensesRoutes = require('./routes/expenses');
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
app.use('/uploads', express.static('uploads'));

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
app.use('/api/expenses', expensesRoutes);
app.use('/api/accounts', accountsRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/transactions', transactionsRoutes);

app.listen(PORT, () => {
  console.log(`TIGOM backend running on http://localhost:${PORT}`);
});