import { Link } from "react-router-dom";
import { formatPeso } from "./dashboardCalc";

export default function BalanceOverview({ total, accounts }) {
  return (
    <section className="card" aria-labelledby="balance-heading">
      <div className="balance-top">
        <div className="balance-heading-group">
          <h2 id="balance-heading" className="card-label">Total balance</h2>
          <span className="balance-count">
            {accounts.length} {accounts.length === 1 ? "account" : "accounts"}
          </span>
        </div>
        {/* connected from App.js /account-overview (Ramil's accountoverview.jsx) */}
        <Link to="/account-overview" className="link">Manage</Link>
      </div>

      <p className="balance-total">{formatPeso(total)}</p>

      {accounts.length === 0 ? (
<<<<<<< HEAD
        <p className="empty">
          No accounts yet.{" "}
          {/* connected from App.js /account-overview (Ramil's accountoverview.jsx) */}
          <Link to="/account-overview" className="link">
            Add one in Accounts
          </Link>
          .
        </p>
=======
        <p className="empty empty--inverse">No wallet yet. Add income in Add Expense, or create a wallet in Account Overview.</p>
>>>>>>> 5f00702 (Integrate backend routes, transactions, and frontend modules)
      ) : (
        <ul className="balance-list">
          {accounts.map((a) => {
            const share = total > 0 ? Math.round((a.balance / total) * 100) : 0;
            return (
              <li key={a.id}>
                <div className="balance-account">
                  <span className="balance-name">{a.name}</span>
                  {a.type && <span className="balance-type">{a.type}</span>}
                </div>
                <div className="balance-figure">
                  <span className="balance-amount">{formatPeso(a.balance)}</span>
                  <span className="balance-share">{share}%</span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
