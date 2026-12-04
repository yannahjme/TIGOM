import { useState } from "react";
import BalanceOverview from "../../components/Pauline/BalanceOverview";
import SpendingSummary from "../../components/Pauline/SpendingSummary";
import BudgetSavings from "../../components/Pauline/BudgetSavings";
import FinancialAlerts from "../../components/Pauline/FinancialAlerts";
import { mockDashboard } from "../../components/Pauline/mockDashboard";
import {
  getAlerts,
  getBudgetProgress,
  getSavingsProgress,
  getSpent,
  getTotalBalance,
} from "../../components/Pauline/dashboardCalc";
import "./Dashboard.css";

const formatToday = () =>
  new Date().toLocaleDateString("en-PH", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });

export default function Dashboard({ data = mockDashboard }) {
  const [period, setPeriod] = useState("weekly");

  const accounts = data.accounts ?? [];
  const transactions = data.transactions ?? [];
  const budget = data.budget ?? { limit: 0, period: "weekly" };
  const savings = data.savings ?? { target: 0, saved: 0 };

  const totalBalance = getTotalBalance(accounts);
  const spent = getSpent(transactions, period);
  const budgetProgress = getBudgetProgress(transactions, budget);
  const savingsProgress = getSavingsProgress(savings);
  const alerts = getAlerts(budgetProgress.percent);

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
      </div>
    </main>
  );
}
