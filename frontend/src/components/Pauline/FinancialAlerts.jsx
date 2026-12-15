import { Link } from "react-router-dom";
<<<<<<< HEAD

export default function FinancialAlerts({ alerts }) {
  return (
    <section className="card" aria-labelledby="alerts-heading">
      <div className="card-head">
        <h2 id="alerts-heading" className="card-label">Alerts</h2>
        {/* connected from App.js /notifications (Cj's NotificationCenter.jsx) */}
=======
export default function FinancialAlerts({ alerts }) {
  return (
    <section className="card alerts-card" aria-labelledby="alerts-heading">
      <div className="card__head">
        <h2 id="alerts-heading" className="card__eyebrow">Alerts</h2>
>>>>>>> 5f00702 (Integrate backend routes, transactions, and frontend modules)
        <Link to="/notifications" className="link">View all</Link>
      </div>

      {alerts.length === 0 ? (
        <div className="alerts-empty">
          <span className="status-dot ok" aria-hidden="true" />
          <p className="empty">You're on track. No alerts right now.</p>
        </div>
      ) : (
        <ul className="alerts">
          {alerts.map((a, i) => (
            <li key={i} className={`alert ${a.level}`}>
              <span className={`status-dot ${a.level}`} aria-hidden="true" />
              <span>{a.message}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
