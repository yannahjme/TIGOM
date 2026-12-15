import { formatPeso } from "./dashboardCalc";

export default function BalanceOverview({ total, accounts }) {
  return (
    <section className="card card--hero balance" aria-labelledby="balance-heading">
      <div className="balance__top">
        <h2 id="balance-heading" className="card__eyebrow">Total balance</h2>
        <span className="balance__count">
          {accounts.length} {accounts.length === 1 ? "account" : "accounts"}
        </span>
      </div>

      <p className="balance__total">{formatPeso(total)}</p>

      {accounts.length === 0 ? (
        <p className="empty empty--inverse">No wallet yet. Add income in Add Expense, or create a wallet in Account Overview.</p>
      ) : (
        <ul className="balance__list">
          {accounts.map((a) => {
            const share = total > 0 ? Math.round((a.balance / total) * 100) : 0;
            return (
              <li key={a.id}>
                <div className="balance__account">
                  <span className="balance__name">{a.name}</span>
                  {a.type && <span className="balance__type">{a.type}</span>}
                </div>
                <div className="balance__figure">
                  <span className="balance__amount">{formatPeso(a.balance)}</span>
                  <span className="balance__share">{share}%</span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
