import React, { useMemo, useState } from "react";
import "./NotificationCenter.css";

const DEFAULT_NOTIFICATIONS = [
  {
    id: 1,
    type: "transaction",
    category: "Alerts",
    title: "Transaction Successful",
    message: "You spent ₱150 at GrabFood.",
    time: "2m ago",
    unread: true,
  },
  {
    id: 2,
    type: "savings",
    category: "Updates",
    title: "Savings Goal Updated",
    message: 'Your "Travel Fund" goal is now ₱5,000.',
    time: "1h ago",
    unread: true,
  },
  {
    id: 3,
    type: "allowance",
    category: "Alerts",
    title: "Allowance Received",
    message: "You received ₱500 allowance this week.",
    time: "3h ago",
    unread: false,
  },
  {
    id: 4,
    type: "budget",
    category: "Alerts",
    title: "Budget Reminder",
    message: "You're 80% of the way to your monthly budget!",
    time: "1d ago",
    unread: false,
  },
  {
    id: 5,
    type: "feature",
    category: "Updates",
    title: "New Feature",
    message: "Try out our new reports feature!",
    time: "1d ago",
    unread: false,
  },
];

function NotificationIcon({ type }) {
  const common = {
    viewBox: "0 0 24 24",
    "aria-hidden": "true",
    focusable: "false",
  };

  const paths = {
    transaction: (
      <>
        <circle cx="12" cy="12" r="8.5" />
        <path d="m8.5 12 2.3 2.3 4.8-5" />
      </>
    ),
    savings: (
      <>
        <rect x="4" y="5" width="16" height="14" rx="2" />
        <path d="M8 5V3.5h8V5M8 10h8M8 14h4" />
      </>
    ),
    allowance: (
      <>
        <rect x="3.5" y="6" width="17" height="13" rx="2" />
        <path d="M3.5 9h17M15 13h2.5" />
      </>
    ),
    budget: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v5M12 7.5h.01" />
      </>
    ),
    feature: (
      <path d="m12 2.8 2.8 5.7 6.3.9-4.6 4.5 1.1 6.3-5.6-3-5.6 3 1.1-6.3-4.6-4.5 6.3-.9L12 2.8Z" />
    ),
  };

  return (
    <svg {...common} className="notification-center__item-icon">
      {paths[type] || paths.budget}
    </svg>
  );
}

/**
 * NotificationCenter
 *
 * Props:
 * - onClose: optional callback when the close button is clicked
 * - onViewAll: optional callback for the "View all notifications" link
 * - notifications: optional array of notification objects
 */
export default function NotificationCenter({
  onClose,
  onViewAll,
  notifications: initialNotifications = DEFAULT_NOTIFICATIONS,
}) {
  const [activeTab, setActiveTab] = useState("All");
  const [notifications, setNotifications] = useState(initialNotifications);

  const unreadCount = notifications.filter((item) => item.unread).length;

  const visibleNotifications = useMemo(() => {
    if (activeTab === "All") return notifications;
    return notifications.filter((item) => item.category === activeTab);
  }, [activeTab, notifications]);

  const markAllAsRead = () => {
    setNotifications((current) =>
      current.map((item) => ({ ...item, unread: false }))
    );
  };

  const markAsRead = (id) => {
    setNotifications((current) =>
      current.map((item) =>
        item.id === id ? { ...item, unread: false } : item
      )
    );
  };

  return (
    <div className="notification-center__backdrop" onClick={onClose}>
      <aside
        className="notification-center"
        aria-label="Notification center"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="notification-center__header">
          <div className="notification-center__heading">
            <div className="notification-center__bell" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4" />
              </svg>
            </div>
            <div>
              <h2>Notifications</h2>
              <p>Stay updated with your account activity.</p>
            </div>
          </div>

          <button
            className="notification-center__close"
            type="button"
            aria-label="Close notifications"
            onClick={onClose}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
        </header>

        <div className="notification-center__tabs" role="tablist" aria-label="Notification filters">
          {["All", "Alerts", "Updates"].map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={activeTab === tab}
              className={`notification-center__tab ${
                activeTab === tab ? "is-active" : ""
              }`}
              onClick={() => setActiveTab(tab)}
            >
              {tab}
              {tab === "All" && unreadCount > 0 && (
                <span className="notification-center__tab-count">
                  {unreadCount}
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="notification-center__list">
          {visibleNotifications.length > 0 ? (
            visibleNotifications.map((item) => (
              <button
                className={`notification-center__item ${
                  item.unread ? "is-unread" : ""
                }`}
                key={item.id}
                type="button"
                onClick={() => markAsRead(item.id)}
                aria-label={`${item.title}. ${item.message} ${item.time}${
                  item.unread ? ". Unread" : ""
                }`}
              >
                <span className="notification-center__icon-wrap">
                  <NotificationIcon type={item.type} />
                </span>

                <span className="notification-center__item-content">
                  <span className="notification-center__item-title">
                    {item.title}
                  </span>
                  <span className="notification-center__message">
                    {item.message}
                  </span>
                  <span className="notification-center__time">{item.time}</span>
                </span>

                {item.unread && (
                  <span className="notification-center__unread-dot" aria-label="Unread" />
                )}
              </button>
            ))
          ) : (
            <div className="notification-center__empty">
              <span className="notification-center__empty-icon">✓</span>
              <strong>You're all caught up!</strong>
              <span>No notifications in this category.</span>
            </div>
          )}
        </div>

        <footer className="notification-center__footer">
          <button
            className="notification-center__mark-read"
            type="button"
            onClick={markAllAsRead}
            disabled={unreadCount === 0}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m5 12 4.5 4.5L19 7" />
            </svg>
            Mark all as read
          </button>

          <button
            className="notification-center__view-all"
            type="button"
            onClick={onViewAll}
          >
            View all notifications
            <span aria-hidden="true">→</span>
          </button>
        </footer>
      </aside>
    </div>
  );
}