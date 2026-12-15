import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import BalanceOverview from "../../components/Pauline/BalanceOverview";
import SpendingSummary from "../../components/Pauline/SpendingSummary";
import BudgetSavings from "../../components/Pauline/BudgetSavings";
import FinancialAlerts from "../../components/Pauline/FinancialAlerts";
import RecentExpenses from "../../components/Pauline/RecentExpenses";
import {
  getBudgetProgress,
  getSavingsProgress,
  getSpent,
  getTotalBalance,
  isInPeriod,
} from "../../components/Pauline/dashboardCalc";
// connected from Cj's NotificationCenter.jsx so Dashboard matches /notifications
import { buildNotifications } from "../Cj/NotificationCenter";
import { api, getStoredUser, getUserId, onDataChanged } from "../../lib/api";
import "./Dashboard.css";

const EMPTY = {
  accounts: [],
  transactions: [],
  budget: { limit: 0, period: "weekly" },
  savings: { target: 0, saved: 0 },
  preferences: { budgetAlerts: true },
};

export default function Dashboard({ data: preview }) {
  const user = getStoredUser();
  const userId = getUserId();

  const [period, setPeriod] = useState("weekly");
  const [data, setData] = useState(preview ?? EMPTY);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(() => !preview && Boolean(userId));
  const [error, setError] = useState("");

  // Load on open, and refresh automatically when another page saves data
  // connected from backend/routes/dashboard.js and backend/routes/wishlist.js
  useEffect(() => {
    if (preview || !userId) return;

    let cancelled = false;

    async function load() {
      try {
        const [next, wishlist] = await Promise.all([
          api(`/api/dashboard/${userId}`),
          api(`/api/wishlist/${userId}`).catch(() => []),
        ]);
        if (cancelled) return;
        const merged = { ...EMPTY, ...next };
        setData(merged);
        setNotifications(buildNotifications(merged, wishlist).slice(0, 3));
        setError("");
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    const stop = onDataChanged(load);
    return () => {
      cancelled = true;
      stop();
    };
  }, [preview, userId]);

  const active = preview ?? data;
  const accounts = active.accounts ?? [];
  const transactions = active.transactions ?? [];
  const budget = active.budget ?? EMPTY.budget;
  const savings = active.savings ?? EMPTY.savings;

  const totalBalance = getTotalBalance(accounts);
  const spent = getSpent(transactions, period);
  const budgetProgress = getBudgetProgress(transactions, budget);
  const savingsProgress = getSavingsProgress(savings);

  const periodExpenses = transactions.filter(
    (t) =>
      t.type === "expense" &&
      t.category !== "Savings" &&
      isInPeriod(t.date, period)
  );

  const recentExpenses = transactions
    .filter((t) => t.type === "expense" && t.category !== "Savings")
    .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0))
    .slice(0, 4);

  const displayName = user?.full_name || user?.fullname || user?.name || "";

  return (
    <div className="dashboard">
      <div className="dashboard-shell">
        <header className="dashboard-header">
          <p className="dashboard-brand">Overview</p>
          <h1>Dashboard</h1>
          <p className="dashboard-subtitle">
            {displayName
              ? `Welcome back, ${displayName.endsWith(".") ? displayName : `${displayName}.`} Here's your spending and budget overview.`
              : "Track your balance, spending, budget, and notifications at a glance."}
          </p>
        </header>

        {!preview && !userId && (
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
          <div className="dashboard-rows">
            <div className="dashboard-top-row">
              <BalanceOverview total={totalBalance} accounts={accounts} />
              <SpendingSummary
                spent={spent}
                period={period}
                expenses={periodExpenses}
                onPeriodChange={setPeriod}
              />
            </div>

            <div className="dashboard-bottom-row">
              <BudgetSavings
                budget={budget}
                budgetProgress={budgetProgress}
                savings={savings}
                savingsProgress={savingsProgress}
              />
              <FinancialAlerts notifications={notifications} />
              <RecentExpenses expenses={recentExpenses} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
