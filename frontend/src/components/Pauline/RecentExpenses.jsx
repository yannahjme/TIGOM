import { Link } from "react-router-dom";
import { formatPeso } from "./dashboardCalc";

function formatShortDate(value) {
  if (!value) return "";
  const date = new Date(
    typeof value === "string" && value.length === 10 ? `${value}T00:00:00` : value
  );
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-PH", { month: "short", day: "numeric" });
}

export default function RecentExpenses({ expenses }) {
  return (
    <section className="card" aria-labelledby="recent-heading">
      <div className="card-head">
        <h2 id="recent-heading" className="card-label">Expenses</h2>
        {/* connected from App.js /transactions (Cj's Transactions.jsx) */}
        <Link to="/transactions" className="link">View all</Link>
      </div>

      {expenses.length === 0 ? (
        <p className="empty">
          No expenses recorded yet.{" "}
          {/* connected from App.js /add-expense (Ramil's addexpense.jsx) */}
          <Link to="/add-expense" className="link">Add an expense</Link>.
        </p>
      ) : (
        <ul className="recent-list">
          {expenses.map((item) => {
            const dateText = formatShortDate(item.date);
            const meta = [item.note, dateText].filter(Boolean).join(" · ");

            return (
              <li key={item.uuid ?? item.id}>
                <div className="recent-info">
                  <span className="recent-category">{item.category}</span>
                  {meta && <span className="recent-meta">{meta}</span>}
                </div>
                <span className="recent-amount">-{formatPeso(item.amount)}</span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}