<<<<<<< HEAD
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
=======
import { useCallback, useEffect, useState } from "react";
>>>>>>> 5f00702 (Integrate backend routes, transactions, and frontend modules)
import BalanceOverview from "../../components/Pauline/BalanceOverview";
import SpendingSummary from "../../components/Pauline/SpendingSummary";
import BudgetSavings from "../../components/Pauline/BudgetSavings";
import FinancialAlerts from "../../components/Pauline/FinancialAlerts";
<<<<<<< HEAD
import RecentExpenses from "../../components/Pauline/RecentExpenses";
=======
>>>>>>> 5f00702 (Integrate backend routes, transactions, and frontend modules)
import {
  getAlerts,
  getBudgetProgress,
  getSavingsProgress,
  getSpent,
  getTotalBalance,
} from "../../components/Pauline/dashboardCalc";
import { api, getUserId, onDataChanged } from "../../lib/api";
import "./Dashboard.css";

const API_BASE = "http://localhost:3001";
const WISHLIST_WAIT_DAYS = 3;

const EMPTY_DATA = {
  accounts: [],
  transactions: [],
  budget: { limit: 0, period: "weekly" },
  savings: { target: 0, saved: 0 },
  nickname: "",
  budgetAlerts: true,
  impulseReminders: true,
  wishlistWaitingCount: 0,
};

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

async function fetchJson(path) {
  const res = await fetch(`${API_BASE}${path}`);
  if (!res.ok) throw new Error(`Request failed: ${path}`);
  return res.json();
}

export default function Dashboard({ data: propData }) {
  const user = getStoredUser();
  const userId = user?.id || user?.user_id;

<<<<<<< HEAD
  const [period, setPeriod] = useState("weekly");
  const [data, setData] = useState(EMPTY_DATA);
  const [loading, setLoading] = useState(() => !propData && Boolean(userId));
  const [error, setError] = useState("");

  useEffect(() => {
    if (propData || !userId) return;

    let cancelled = false;

    async function loadDashboard() {
      const [accountsRes, transactionsRes, settingsRes, wishlistRes] =
        await Promise.allSettled([
          // connected from backend/routes/accounts.js
          fetchJson(`/api/accounts/${userId}`),
          // connected from backend/routes/transactions.js
          fetchJson(`/api/transactions/${userId}`),
          // connected from backend/routes/settings.js (Von's settings.jsx)
          fetchJson(`/api/settings/${userId}`),
          // connected from backend/routes/wishlist.js (Von's Wishlist.jsx)
          fetchJson(`/api/wishlist/${userId}`),
        ]);

      if (cancelled) return;

      const allFailed = [accountsRes, transactionsRes, settingsRes, wishlistRes].every(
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

      const transactions =
        transactionsRes.status === "fulfilled" && Array.isArray(transactionsRes.value)
          ? transactionsRes.value.map((t) => ({
              id: t.id,
              type: t.type === "income" ? "income" : "expense",
              category: t.category,
              note: t.note || "",
              amount: Number(t.amount || 0),
              date: t.date || t.created_at,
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
        transactions,
        budget: {
          limit: Number(settings.budgetLimit || 0),
          period: settings.budgetPeriod === "monthly" ? "monthly" : "weekly",
        },
        savings: {
          target: Number(settings.savingsTarget || 0),
          saved: savedAmount,
        },
        nickname: settings.nickname || "",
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
=======
const EMPTY = {
  accounts: [],
  transactions: [],
  budget: { limit: 0, period: "weekly" },
  savings: { target: 0, saved: 0 },
  preferences: { budgetAlerts: true },
};

// Pass `data` only to preview the page with fixed numbers; normally the
// dashboard loads the logged-in user's real figures from the backend.
export default function Dashboard({ data: preview }) {
  const userId = getUserId();
  const [period, setPeriod] = useState("weekly");
  const [data, setData] = useState(preview ?? EMPTY);
  const [state, setState] = useState(preview || !userId ? "ready" : "loading");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (preview || !userId) return;
    try {
      setData({ ...EMPTY, ...(await api(`/api/dashboard/${userId}`)) });
      setError("");
      setState("ready");
    } catch (err) {
      setError(err.message);
      setState("ready");
    }
  }, [preview, userId]);

  // Load on open, and again whenever another page saves money data or settings
  useEffect(() => {
    load();
    return onDataChanged(load);
  }, [load]);

  const accounts = data.accounts ?? [];
  const transactions = data.transactions ?? [];
  const budget = data.budget ?? EMPTY.budget;
  const savings = data.savings ?? EMPTY.savings;
>>>>>>> 5f00702 (Integrate backend routes, transactions, and frontend modules)

  const totalBalance = getTotalBalance(accounts);
  const spent = getSpent(transactions, period);
  const budgetProgress = getBudgetProgress(transactions, budget);
  const savingsProgress = getSavingsProgress(savings);
<<<<<<< HEAD

  const recentExpenses = transactions
    .filter((t) => t.type === "expense")
    .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0))
    .slice(0, 5);

  const displayName =
    active.nickname || user?.full_name || user?.fullname || user?.name || "";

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
=======
  const alerts = getAlerts(
    budgetProgress.percent,
    data.preferences?.budgetAlerts !== false
  );
>>>>>>> 5f00702 (Integrate backend routes, transactions, and frontend modules)

  return (
    <div className="dashboard">
      <div className="dashboard-shell">
        <header className="dashboard-header">
          <div>
            <p className="dashboard-brand">Overview</p>
            <h1>Dashboard</h1>
            <p className="dashboard-subtitle">
              {displayName
                ? `Welcome back, ${displayName}. Here's your spending and budget overview.`
                : "Track your balance, spending, budget, and alerts at a glance."}
            </p>
          </div>

          {/* connected from App.js /add-expense (Ramil's addexpense.jsx) */}
          <Link to="/add-expense" className="btn-primary">
            + Add Expense
          </Link>
        </header>

<<<<<<< HEAD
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
              <RecentExpenses expenses={recentExpenses} />
            </div>
          </div>
        )}
=======
        {!userId && !preview && (
          <p className="empty">Please log in to see your dashboard.</p>
        )}
        {error && <p className="empty" role="alert">{error}</p>}

        {state === "loading" ? (
          <p className="empty">Loading your dashboard...</p>
        ) : (
          <div className="dashboard__layout">
            <div className="dashboard__primary">
              <BalanceOverview total={totalBalance} accounts={accounts} />
              <BudgetSavings
                budget={budget}
                budgetProgress={budgetProgress}
                savings={savings}
                savingsProgress={savingsProgress}
              />
            </div>

            <div className="dashboard__secondary">
              <SpendingSummary
                spent={spent}
                period={period}
                onPeriodChange={setPeriod}
              />
              <FinancialAlerts alerts={alerts} />
            </div>
          </div>
        )}
>>>>>>> 5f00702 (Integrate backend routes, transactions, and frontend modules)
      </div>
    </div>
  );
}
