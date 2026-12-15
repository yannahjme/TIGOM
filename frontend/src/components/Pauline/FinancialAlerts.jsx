import { Link } from "react-router-dom";
export default function FinancialAlerts({ alerts }) {
  return (
    <section className="card alerts-card" aria-labelledby="alerts-heading">
      <div className="card__head">
        <h2 id="alerts-heading" className="card__eyebrow">Alerts</h2>
        <Link to="/notifications" className="link">View all</Link>
      </div>

      {alerts.length === 0 ? (
        <div className="alerts__empty">
          <span className="status-dot status-dot--ok" aria-hidden="true" />
          <p className="empty">You're on track. No alerts right now.</p>
        </div>
      ) : (
        <ul className="alerts">
          {alerts.map((a, i) => (
            <li key={i} className={`alert alert--${a.level}`}>
              <span
                className={`status-dot status-dot--${a.level}`}
                aria-hidden="true"
              />
              <span>{a.message}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
