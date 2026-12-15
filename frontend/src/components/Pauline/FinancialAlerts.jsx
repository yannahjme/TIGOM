import { Link } from "react-router-dom";

function getLevel(item) {
  if (item.level) return item.level;
  if (item.title === "Over Budget") return "danger";
  if (item.title === "Budget Reminder" || item.title === "Wait Before You Buy") {
    return "warning";
  }
  return "ok";
}

export default function FinancialAlerts({ notifications = [] }) {
  return (
    <section className="card" aria-labelledby="notifications-heading">
      <div className="card-head">
        <h2 id="notifications-heading" className="card-label">Notifications</h2>
        {/* connected from App.js /notifications (Cj's NotificationCenter.jsx) */}
        <Link to="/notifications" className="link">View all</Link>
      </div>

      {notifications.length === 0 ? (
        <div className="alerts-empty">
          <span className="status-dot ok" aria-hidden="true" />
          <p className="empty">You're all caught up. No notifications right now.</p>
        </div>
      ) : (
        <ul className="alerts">
          {notifications.map((item, i) => {
            const level = getLevel(item);
            return (
              <li key={item.id ?? i} className={`alert ${level}`}>
                <span className={`status-dot ${level}`} aria-hidden="true" />
                <div className="alert-body">
                  {item.title && (
                    <div className="alert-top">
                      <span className="alert-title">{item.title}</span>
                      {item.time && <span className="alert-time">{item.time}</span>}
                    </div>
                  )}
                  <span className="alert-message">{item.message}</span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
