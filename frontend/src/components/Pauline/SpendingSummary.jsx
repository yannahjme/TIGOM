import { formatPeso } from "./dashboardCalc";

const PERIODS = [
  { value: "daily", label: "Day" },
  { value: "weekly", label: "Week" },
  { value: "monthly", label: "Month" },
];

export default function SpendingSummary({ spent, period, onPeriodChange }) {
  const current = PERIODS.find((p) => p.value === period) || PERIODS[0];
  const label = current.label.toLowerCase();

  return (
    <section className="card" aria-labelledby="spending-heading">
      <div className="card-head">
        <h2 id="spending-heading" className="card-label">Spending</h2>

        <div className="tabs" role="tablist" aria-label="Spending period">
          {PERIODS.map((p) => (
            <button
              key={p.value}
              type="button"
              role="tab"
              aria-selected={p.value === period}
              className={p.value === period ? "tab active" : "tab"}
              onClick={() => onPeriodChange(p.value)}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="spending-body">
        <p className="spending-total">{formatPeso(spent)}</p>
        <p className="muted">
          {spent === 0 ? `No spending this ${label} yet.` : `Spent this ${label}`}
        </p>
      </div>
    </section>
  );
}
