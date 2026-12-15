export const formatPeso = (n) =>
  "₱" + Number(n || 0).toLocaleString("en-PH", { maximumFractionDigits: 0 });

export const getTotalBalance = (accounts = []) =>
  accounts.reduce((sum, a) => sum + Number(a.balance || 0), 0);

// Parse "YYYY-MM-DD" dates from SQLite as local midnight instead of UTC
const toLocalDate = (value) =>
  new Date(
    typeof value === "string" && value.length === 10 ? `${value}T00:00:00` : value
  );

// daily = today, weekly = last 7 days, monthly = this calendar month
export const isInPeriod = (dateStr, period) => {
  if (!dateStr) return false;
  const date = toLocalDate(dateStr);
  if (Number.isNaN(date.getTime())) return false;

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  if (period === "daily") return date >= startOfToday;
  if (period === "weekly") {
    const start = new Date(startOfToday);
    start.setDate(start.getDate() - 6);
    return date >= start;
  }
  return (
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear()
  );
};

export const getSpent = (transactions = [], period) =>
  transactions
    .filter((t) => t.type === "expense" && isInPeriod(t.date, period))
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);

export const getBudgetProgress = (transactions, budget) => {
  const period = budget.period === "monthly" ? "monthly" : "weekly";
  const limit = Number(budget.limit || 0);
  const used = getSpent(transactions, period);
  const percent = limit > 0 ? Math.round((used / limit) * 100) : 0;

  return {
    used,
    percent,
    remaining: Math.max(limit - used, 0),
    over: Math.max(used - limit, 0),
  };
};

export const getSavingsProgress = (savings) => {
  const target = Number(savings.target || 0);
  const saved = Number(savings.saved || 0);
  const percent =
    target > 0 ? Math.min(Math.round((saved / target) * 100), 100) : 0;

  return { percent, remaining: Math.max(target - saved, 0) };
};

export const getAlerts = (budgetPercent) => {
  const alerts = [];
  if (budgetPercent >= 100) {
    alerts.push({ level: "danger", message: "You went over your budget." });
  } else if (budgetPercent >= 80) {
    alerts.push({
      level: "warning",
      message: `${budgetPercent}% of your budget is used.`,
    });
  }
  return alerts;
};
