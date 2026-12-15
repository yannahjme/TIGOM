# TIGOM
Tigom - a budget tracker

## Running

    cd backend  && npm install && npm start      # http://localhost:3001
    cd frontend && npm install && npm run dev

## How the money data flows

- `transactions` (income + expense) is the single source of truth. Saving an entry
  also moves the wallet balance in `accounts` in one database transaction.
- Dashboard "Total balance" = sum of wallet balances (`GET /api/dashboard/:userId`).
- Budget preferences saved in Settings (`user_settings`) are returned by the same
  dashboard call, so Dashboard, Add Expense and Budget pages all show them.
- After any save, pages call `notifyDataChanged()` (`frontend/src/lib/api.js`) so the
  Dashboard and sidebar reload immediately.
