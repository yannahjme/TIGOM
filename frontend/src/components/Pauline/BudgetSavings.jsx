import { formatPeso } from "./dashboardCalc";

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
        className={`bar__fill bar__fill--${level}`}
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
  const level =
    budgetProgress.percent >= 100
      ? "danger"
      : budgetProgress.percent >= 80
        ? "warning"
        : "ok";

  const statusLabel =
    level === "danger"
      ? "Over budget"
      : level === "warning"
        ? "Near limit"
        : "On track";

  return (
    <section className="card goals" aria-labelledby="goals-heading">
      <h2 id="goals-heading" className="card__eyebrow">Budget &amp; savings</h2>

      <div className="goals__list">
        <div className="goal">
          <div className="goal__head">
            <div className="goal__label-group">
              <span className="goal__title">
                {budget.period === "monthly" ? "Monthly" : "Weekly"} budget
              </span>
              <span className={`status-tag status-tag--${level}`}>
                {statusLabel}
              </span>
            </div>
            <strong className="goal__percent">{budgetProgress.percent}%</strong>
          </div>

          <ProgressBar percent={budgetProgress.percent} level={level} />

          <div className="goal__meta">
            <span>
              {formatPeso(budgetProgress.used)} of {formatPeso(budget.limit)} used
            </span>
            <span
              className={
                budgetProgress.over > 0
                  ? "goal__delta goal__delta--danger"
                  : "goal__delta"
              }
            >
              {budgetProgress.over > 0
                ? `${formatPeso(budgetProgress.over)} over`
                : `${formatPeso(budgetProgress.remaining)} left`}
            </span>
          </div>
        </div>

        <div className="goal">
          <div className="goal__head">
            <span className="goal__title">Savings goal</span>
            <strong className="goal__percent">{savingsProgress.percent}%</strong>
          </div>

          <ProgressBar percent={savingsProgress.percent} level="ok" />

          <div className="goal__meta">
            <span>
              {formatPeso(savings.saved)} of {formatPeso(savings.target)} saved
            </span>
            <span className="goal__delta">
              {formatPeso(savingsProgress.remaining)} to go
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
