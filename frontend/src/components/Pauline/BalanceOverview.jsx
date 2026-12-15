import { useState } from "react";
import { Link } from "react-router-dom";
import { formatPeso } from "./dashboardCalc";

export default function BalanceOverview({ total, accounts }) {
  const [atBottom, setAtBottom] = useState(false);
  const canScroll = accounts.length > 3;

  function handleScroll(e) {
    const el = e.currentTarget;
    setAtBottom(el.scrollTop + el.clientHeight >= el.scrollHeight - 4);
  }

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
        <p className="empty">
          No wallet yet.{" "}
          <Link to="/add-expense" className="link">Add income</Link> or{" "}
          <Link to="/account-overview" className="link">create a wallet</Link>.
        </p>
      ) : (
        <>
          <div className={canScroll && !atBottom ? "balance-list-wrap has-more" : "balance-list-wrap"}>
            <ul className="balance-list" onScroll={canScroll ? handleScroll : undefined}>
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
          </div>

          {canScroll && (
            <p className={atBottom ? "balance-scroll-hint is-end" : "balance-scroll-hint"}>
              {atBottom ? "All accounts shown" : "Scroll for more"}
            </p>
          )}
        </>
      )}
    </section>
  );
}
