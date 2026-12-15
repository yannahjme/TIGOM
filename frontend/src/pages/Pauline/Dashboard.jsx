import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import BalanceOverview from "../../components/Pauline/BalanceOverview";
import SpendingSummary from "../../components/Pauline/SpendingSummary";
import BudgetSavings from "../../components/Pauline/BudgetSavings";
import FinancialAlerts from "../../components/Pauline/FinancialAlerts";
import {
  getAlerts,
  getBudgetProgress,
  getSavingsProgress,
  getSpent,
  getTotalBalance,
} from "../../components/Pauline/dashboardCalc";
import "./Dashboard.css";

const API_BASE = "http://localhost:3001";
const WISHLIST_WAIT_DAYS = 3;

const EMPTY_DATA = {
  accounts: [],
  transactions: [],
  budget: { limit: 0, period: "weekly" },
  savings: { target: 0, saved: 0 },
  budgetAlerts: true,
  impulseReminders: true,
  wishlistWaitingCount: 0,
};

const formatToday = () =>
  new Date().toLocaleDateString("en-PH", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });

// connected from Ramil's login.jsx (tigomUser stored in localStorage/sessionStorage)
function getStoredUser() {
  try {
    const raw =
      localStorage.getItem("tigomUser") || sessionStorage.getItem("tigomUser");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

// connected from Ramil's addexpense.jsx (localStorage fallback while /api/transactions doesn't exist)
function getLocalTransactions() {
  try {
    const saved = JSON.parse(localStorage.getItem("tigomTransactions") || "[]");
    if (!Array.isArray(saved)) return [];
    return saved.map((t) => ({
      id: `local-${t.id}`,
      type: t.type === "income" ? "income" : "expense",
      category: t.category || "Other",
      amount: Number(t.amount || 0),
      date: t.date,
    }));
  } catch {
    return [];
  }
}

async function fetchJson(path) {
  const res = await fetch(`${API_BASE}${path}`);
  if (!res.ok) throw new Error(`Request failed: ${path}`);
  return res.json();
}

export default function Dashboard({ data: propData }) {
  const user = getStoredUser();
  const userId = user?.id || user?.user_id;

  const [today] = useState(formatToday);
  const [period, setPeriod] = useState("weekly");
  const [data, setData] = useState(EMPTY_DATA);
  const [loading, setLoading] = useState(() => !propData && Boolean(userId));
  const [error, setError] = useState("");

  useEffect(() => {
    if (propData || !userId) return;

    let cancelled = false;

    async function loadDashboard() {
      const [accountsRes, expensesRes, settingsRes, wishlistRes] =
        await Promise.allSettled([
          // connected from backend/routes/accounts.js
          fetchJson(`/api/accounts/${userId}`),
          // connected from backend/routes/expenses.js
          fetchJson(`/api/expenses/${userId}`),
          // connected from backend/routes/settings.js (Von's settings.jsx)
          fetchJson(`/api/settings/${userId}`),
          // connected from backend/routes/wishlist.js (Von's Wishlist.jsx)
          fetchJson(`/api/wishlist/${userId}`),
        ]);

      if (cancelled) return;

      const allFailed = [accountsRes, expensesRes, settingsRes, wishlistRes].every(
        (r) => r.status === "rejected"
      );

      if (allFailed) {
        setError(
          "Could not reach the backend server. Make sure it is running on port 3001."
        );
        setData(EMPTY_DATA);
        setLoading(false);
        return;
      }

      const accounts =
        accountsRes.status === "fulfilled" && Array.isArray(accountsRes.value)
          ? accountsRes.value.map((a) => ({
              id: a.account_id,
              name: a.account_name,
              type: a.account_type,
              balance: Number(a.balance || 0),
            }))
          : [];

      const serverExpenses =
        expensesRes.status === "fulfilled" && Array.isArray(expensesRes.value)
          ? expensesRes.value.map((e) => ({
              id: e.expense_id,
              type: "expense",
              category: e.category,
              amount: Number(e.amount || 0),
              date: e.expense_date || e.created_at,
            }))
          : [];

      const settings =
        settingsRes.status === "fulfilled" ? settingsRes.value : {};

      const wishlistItems =
        wishlistRes.status === "fulfilled" && Array.isArray(wishlistRes.value)
          ? wishlistRes.value
          : [];

      const nowMs = Date.now();
      const wishlistWaitingCount = wishlistItems.filter((item) => {
        const waited = Math.floor(
          (nowMs - new Date(item.addedAt).getTime()) / 86400000
        );
        return waited < WISHLIST_WAIT_DAYS;
      }).length;

      // No savings-goals table in backend yet; uses total account balance
      const savedAmount = getTotalBalance(accounts);

      setData({
        accounts,
        transactions: [...serverExpenses, ...getLocalTransactions()],
        budget: {
          limit: Number(settings.budgetLimit || 0),
          period: settings.budgetPeriod === "monthly" ? "monthly" : "weekly",
        },
        savings: {
          target: Number(settings.savingsTarget || 0),
          saved: savedAmount,
        },
        budgetAlerts: settings.budgetAlerts ?? true,
        impulseReminders: settings.impulseReminders ?? true,
        wishlistWaitingCount,
      });
      setError("");
      setLoading(false);
    }

    loadDashboard();

    return () => {
      cancelled = true;
    };
  }, [propData, userId]);

  const active = propData || data;
  const accounts = active.accounts ?? [];
  const transactions = active.transactions ?? [];
  const budget = active.budget ?? { limit: 0, period: "weekly" };
  const savings = active.savings ?? { target: 0, saved: 0 };

  const totalBalance = getTotalBalance(accounts);
  const spent = getSpent(transactions, period);
  const budgetProgress = getBudgetProgress(transactions, budget);
  const savingsProgress = getSavingsProgress(savings);

  const alerts = [
    ...(active.budgetAlerts !== false ? getAlerts(budgetProgress.percent) : []),
    ...(active.impulseReminders && active.wishlistWaitingCount > 0
      ? [
          {
            level: "warning",
            message: `${active.wishlistWaitingCount} wishlist ${
              active.wishlistWaitingCount === 1 ? "item is" : "items are"
            } still in the ${WISHLIST_WAIT_DAYS}-day waiting period.`,
          },
        ]
      : []),
  ];

  return (
    <div className="dashboard">
      <div className="dashboard-shell">
        <header className="dashboard-header">
          <p className="dashboard-brand">Tigom</p>
          <div className="dashboard-title-row">
            <h1>Dashboard</h1>
            <span className="dashboard-date">{today}</span>
          </div>
        </header>

        {!propData && !userId && (
          <div className="dashboard-banner" role="status">
            <span>Log in to view your accounts, budget, and expenses.</span>
            <Link to="/login" className="link">
              Log in
            </Link>
          </div>
        )}

        {error && (
          <div className="dashboard-banner danger" role="alert">
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <p className="muted">Loading dashboard...</p>
        ) : (
          <div className="dashboard-layout">
            <div className="dashboard-primary">
              <BalanceOverview total={totalBalance} accounts={accounts} />
              <BudgetSavings
                budget={budget}
                budgetProgress={budgetProgress}
                savings={savings}
                savingsProgress={savingsProgress}
              />
            </div>

            <div className="dashboard-secondary">
              <SpendingSummary
                spent={spent}
                period={period}
                onPeriodChange={setPeriod}
              />
              <FinancialAlerts alerts={alerts} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
