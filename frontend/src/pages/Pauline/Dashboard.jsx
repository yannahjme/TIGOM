import { useCallback, useEffect, useState } from "react";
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
import { api, getUserId, onDataChanged } from "../../lib/api";
import "./Dashboard.css";

const formatToday = () =>
  new Date().toLocaleDateString("en-PH", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });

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

  const totalBalance = getTotalBalance(accounts);
  const spent = getSpent(transactions, period);
  const budgetProgress = getBudgetProgress(transactions, budget);
  const savingsProgress = getSavingsProgress(savings);
  const alerts = getAlerts(
    budgetProgress.percent,
    data.preferences?.budgetAlerts !== false
  );

  return (
    <main className="dashboard">
      <div className="dashboard__shell">
        <header className="dashboard__header">
          <p className="dashboard__eyebrow">Tigom</p>
          <div className="dashboard__title-row">
            <h1>Dashboard</h1>
            <span className="dashboard__date">{formatToday()}</span>
          </div>
        </header>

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
      </div>
    </main>
  );
}
