// Small helpers shared by the route files.

const todayLocal = () => {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const isDateOnly = (value) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00`));

// Accepts "2026-12-15" or a full ISO string and returns "YYYY-MM-DD"
const toDateOnly = (value) => {
  if (!value) return todayLocal();
  const text = String(value);
  const head = text.slice(0, 10);
  return isDateOnly(head) ? head : null;
};

// Money amounts are stored in pesos, rounded to centavos
const toAmount = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : NaN;
};

const toUserId = (value) => {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
};

module.exports = { todayLocal, toDateOnly, toAmount, toUserId };
