import { formatPeso } from "./dashboardCalc";

const PERIODS = [
  { value: "daily", label: "Day" },
  { value: "weekly", label: "Week" },
  { value: "monthly", label: "Month" },
];

export default function SpendingSummary({ spent, period, onPeriodChange }) {
  const current = PERIODS.find((p) => p.value === period) || PERIODS[0];

  return (
    <section className="card spending" aria-labelledby="spending-heading">
      <div className="card__head">
        <h2 id="spending-heading" className="card__eyebrow">Spending</h2>

        <div className="tabs" role="tablist" aria-label="Spending period">
          {PERIODS.map((p) => (
            <button
              key={p.value}
              type="button"
              role="tab"
              aria-selected={p.value === period}
              className={p.value === period ? "tab tab--active" : "tab"}
              onClick={() => onPeriodChange(p.value)}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="spending__body">
        <p className="spending__total">{formatPeso(spent)}</p>
        <p className="muted">
          {spent === 0
            ? `No spending this ${current.label.toLowerCase()} yet.`
            : `Spent this ${current.label.toLowerCase()}`}
        </p>
      </div>
    </section>
  );
}
