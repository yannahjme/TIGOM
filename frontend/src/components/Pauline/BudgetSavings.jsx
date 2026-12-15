import { Link } from "react-router-dom";
import { formatPeso } from "./dashboardCalc";

const BUDGET_STATUS = {
  ok: "On track",
  warning: "Near limit",
  danger: "Over budget",
};

function getBudgetLevel(percent) {
  if (percent >= 100) return "danger";
  if (percent >= 80) return "warning";
  return "ok";
}

function ProgressBar({ percent, level }) {
  const clamped = Math.max(0, Math.min(percent, 100));

  return (
    <div
      className="bar"
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={`bar-fill ${level}`}
        style={{ transform: `scaleX(${clamped / 100})` }}
      />
    </div>
  );
}

export default function BudgetSavings({
  budget,
  budgetProgress,
  savings,
  savingsProgress,
}) {
  const level = getBudgetLevel(budgetProgress.percent);

  return (
    <section className="card" aria-labelledby="goals-heading">
      <div className="card-head">
        <h2 id="goals-heading" className="card-label">Budget &amp; savings</h2>
        {/* connected from App.js /settings (Von's settings.jsx) */}
        <Link to="/settings" className="link">Edit limits</Link>
      </div>

      <div className="goals-list">
        <div className="goal">
          <div className="goal-head">
            <div className="goal-label-group">
              <span className="goal-title">
                {budget.period === "monthly" ? "Monthly" : "Weekly"} budget
              </span>
              <span className={`status-tag ${level}`}>
                {BUDGET_STATUS[level]}
              </span>
            </div>
            <strong className="goal-percent">{budgetProgress.percent}%</strong>
          </div>

          <ProgressBar percent={budgetProgress.percent} level={level} />

          <div className="goal-meta">
            <span>
              {formatPeso(budgetProgress.used)} of {formatPeso(budget.limit)} used
            </span>
            <span className={budgetProgress.over > 0 ? "goal-delta danger" : "goal-delta"}>
              {budgetProgress.over > 0
                ? `${formatPeso(budgetProgress.over)} over`
                : `${formatPeso(budgetProgress.remaining)} left`}
            </span>
          </div>
        </div>

        <div className="goal">
          <div className="goal-head">
            <span className="goal-title">Savings goal</span>
            <strong className="goal-percent">{savingsProgress.percent}%</strong>
          </div>

          <ProgressBar percent={savingsProgress.percent} level="ok" />

          <div className="goal-meta">
            <span>
              {formatPeso(savings.saved)} of {formatPeso(savings.target)} saved
            </span>
            <span className="goal-delta">
              {formatPeso(savingsProgress.remaining)} to go
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
