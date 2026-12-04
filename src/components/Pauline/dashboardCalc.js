export const formatPeso = (n) =>
  "₱" + Number(n || 0).toLocaleString("en-PH", { maximumFractionDigits: 0 });

export const getTotalBalance = (accounts = []) =>
  accounts.reduce((sum, a) => sum + a.balance, 0);

// daily = today, weekly = last 7 days, monthly = this calendar month
export const isInPeriod = (dateStr, period) => {
  const date = new Date(dateStr);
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
    .reduce((sum, t) => sum + t.amount, 0);

export const getBudgetProgress = (transactions, budget) => {
  const period = budget.period === "monthly" ? "monthly" : "weekly";
  const used = getSpent(transactions, period);
  const percent = budget.limit > 0 ? Math.round((used / budget.limit) * 100) : 0;
  return {
    used,
    percent,
    remaining: Math.max(budget.limit - used, 0),
    over: Math.max(used - budget.limit, 0),
  };
};

export const getSavingsProgress = (savings) => {
  const percent =
    savings.target > 0
      ? Math.min(Math.round((savings.saved / savings.target) * 100), 100)
      : 0;
  return { percent, remaining: Math.max(savings.target - savings.saved, 0) };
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
