// temporary mock data to see how values look like in the dashboard

const daysAgo = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString();
};

export const mockDashboard = {
  accounts: [
    { id: 1, name: "Cash", type: "cash", balance: 1200 },
    { id: 2, name: "E-Wallet", type: "ewallet", balance: 4200 },
  ],
  transactions: [
    { id: 1, type: "expense", category: "Food", amount: 120, date: daysAgo(0) },
    { id: 2, type: "expense", category: "Transport", amount: 60, date: daysAgo(0) },
    { id: 3, type: "expense", category: "Food", amount: 250, date: daysAgo(2) },
    { id: 4, type: "expense", category: "School", amount: 400, date: daysAgo(4) },
    { id: 5, type: "expense", category: "Load", amount: 100, date: daysAgo(6) },
    { id: 6, type: "expense", category: "Food", amount: 600, date: daysAgo(12) },
    { id: 7, type: "income", category: "Allowance", amount: 2000, date: daysAgo(1) },
  ],
  budget: { limit: 1000, period: "weekly" },
  savings: { target: 5000, saved: 1500 },
};
