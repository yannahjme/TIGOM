// @refresh reset
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { api, getUserId, onDataChanged } from "../../lib/api";
import {
  getBudgetProgress,
  getSavingsProgress,
  formatPeso,
} from "../../components/Pauline/dashboardCalc";
import { uuidv4 } from "../../utils/uuid";

// ---- Turning real data into notifications --------------------------------

const toDate = (value) =>
  typeof value === "string" && /^\d{4}-\d{2}-\d{2} \d{2}:/.test(value)
    ? new Date(`${value.replace(" ", "T")}Z`) // SQLite stores UTC
    : new Date(value);

const timeAgo = (value) => {
  const minutes = Math.max(0, Math.floor((Date.now() - toDate(value)) / 60000));
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h ago`;
  return `${Math.floor(minutes / 1440)}d ago`;
};

const WAIT_DAYS = 3; // same cooling-off period as the Wishlist page

// Everything below comes from the user's own data and Settings, so a
// notification only appears when there is a real reason for it.
export function buildNotifications(dashboard, wishlist = []) {
  const list = [];
  const prefs = dashboard.preferences || {};
  const budget = dashboard.budget || { limit: 0, period: "weekly" };
  const transactions = dashboard.transactions || [];
  const now = new Date().toISOString();

  // Budget alerts (Settings > Notification preferences > Budget alerts)
  if (prefs.budgetAlerts !== false && Number(budget.limit) > 0) {
    const { percent, over } = getBudgetProgress(transactions, budget);
    const label = budget.period === "monthly" ? "monthly" : "weekly";
    if (percent >= 100) {
      list.push({
        id: `budget-over-${label}-${new Date().toISOString().slice(0, 7)}`,
        uuid: uuidv4(),
        type: "budget",
        category: "Alerts",
        title: "Over Budget",
        message: `You are ${formatPeso(over)} over your ${label} budget of ${formatPeso(budget.limit)}.`,
        at: now,
      });
    } else if (percent >= 80) {
      list.push({
        id: `budget-near-${label}-${new Date().toISOString().slice(0, 7)}`,
        uuid: uuidv4(),
        type: "budget",
        category: "Alerts",
        title: "Budget Reminder",
        message: `You're ${percent}% of the way to your ${label} budget!`,
        at: now,
      });
    }
  }

  // Savings goal (Settings > Budget preferences > Savings target)
  const savings = dashboard.savings || { target: 0, saved: 0 };
  const { percent: savedPercent } = getSavingsProgress(savings);
  if (savings.target > 0 && savings.saved > 0) {
    list.push({
      id: `savings-${savedPercent >= 100 ? "done" : "progress"}`,
      uuid: uuidv4(),
      type: "savings",
      category: "Updates",
      title: savedPercent >= 100 ? "Savings Goal Reached" : "Savings Goal Progress",
      message:
        savedPercent >= 100
          ? `You reached your ${formatPeso(savings.target)} savings goal.`
          : `You saved ${formatPeso(savings.saved)} of ${formatPeso(savings.target)} (${savedPercent}%).`,
      at: now,
    });
  }

  // Impulse purchase reminders (wishlist items still in the cooling-off period)
  if (prefs.impulseReminders !== false) {
    wishlist
      .filter((i) => (Date.now() - toDate(i.addedAt)) / 86400000 < WAIT_DAYS)
      .forEach((i) =>
        list.push({
          id: `wish-${i.id}`,
          uuid: i.uuid || uuidv4(),
          type: "savings",
          category: "Updates",
          title: "Wait Before You Buy",
          message: `"${i.name}" (${formatPeso(i.price)}) is still in its ${WAIT_DAYS}-day cooling-off period.`,
          at: toDate(i.addedAt).toISOString(),
        })
      );
  }

  // Weekly report reminder
  if (prefs.reportReminders !== false && transactions.length > 0) {
    const monday = new Date();
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
    list.push({
      id: `report-${monday.toISOString().slice(0, 10)}`,
      uuid: uuidv4(),
      type: "feature",
      category: "Updates",
      title: "Weekly Report",
      message: "Your weekly spending report is ready in Analytics.",
      at: monday.toISOString(),
    });
  }

  // Recent entries
  transactions.slice(0, 10).forEach((t) =>
    list.push({
      id: `tx-${t.id}`,
      uuid: t.uuid || uuidv4(),
      type: t.type === "income" ? "allowance" : "transaction",
      category: "Alerts",
      title: t.type === "income" ? "Income Received" : "Expense Recorded",
      message:
        t.type === "income"
          ? `You received ${formatPeso(t.amount)} (${t.category}).`
          : `You spent ${formatPeso(t.amount)} on ${t.category}.`,
      at: t.created_at || `${t.date}T00:00:00`,
    })
  );

  return list
    .sort((a, b) => toDate(b.at) - toDate(a.at))
    .map((n) => ({ ...n, time: timeAgo(n.at) }));
}

const readKey = (userId) => `tigom_read_notifications_v1_${userId || "guest"}`;

const loadRead = (userId) => {
  try {
    const saved = JSON.parse(localStorage.getItem(readKey(userId)));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
};

function NotificationIcon({ type }) {
  const common = {
    viewBox: "0 0 24 24",
    width: 20,
    height: 20,
    "aria-hidden": "true",
    focusable: "false",
    style: { width: 20, height: 20, flexShrink: 0 },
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
 * - onClose: optional callback when the close button or Escape is triggered
 * - onViewAll: optional callback for the "View all notifications" link
 * - notifications: optional array of notification objects
 */
export default function NotificationCenter({
  onClose,
  onViewAll,
  notifications: override,
}) {
  const userId = getUserId();
  const [activeTab, setActiveTab] = useState("All");
  const [showAll, setShowAll] = useState(false);
  const [items, setItems] = useState(override || []);
  const [readIds, setReadIds] = useState(() => loadRead(userId));
  const [loading, setLoading] = useState(!override && Boolean(userId));
  const [error, setError] = useState("");

  const tabsWithUuid = useMemo(
    () =>
      ["All", "Alerts", "Updates"].map((tab) => ({
        uuid: uuidv4(),
        label: tab,
      })),
    []
  );

  useEffect(() => {
    if (!onClose) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const load = useCallback(async () => {
    if (override || !userId) return;
    try {
      const dashboard = await api(`/api/dashboard/${userId}`);
      const wishlist = await api(`/api/wishlist/${userId}`).catch(() => []);
      setItems(buildNotifications(dashboard, wishlist));
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [override, userId]);

  useEffect(() => {
    load();
    return onDataChanged(load);
  }, [load]);

  const saveRead = (ids) => {
    setReadIds(ids);
    try {
      localStorage.setItem(readKey(userId), JSON.stringify(ids));
    } catch {
      // Storage unavailable: read marks just won't be remembered
    }
  };

  const notifications = useMemo(
    () =>
      items.map((item) => ({
        ...item,
        unread: override ? item.unread : !readIds.includes(item.id),
      })),
    [items, readIds, override]
  );

  const unreadCount = notifications.filter((item) => item.unread).length;

  const PREVIEW_COUNT = 5;
  const filtered = useMemo(
    () =>
      activeTab === "All"
        ? notifications
        : notifications.filter((item) => item.category === activeTab),
    [activeTab, notifications]
  );
  // The panel shows the latest few; "View all" reveals the rest
  const visibleNotifications = showAll ? filtered : filtered.slice(0, PREVIEW_COUNT);
  const hiddenCount = filtered.length - visibleNotifications.length;
  const canToggle = hiddenCount > 0 || (showAll && filtered.length > PREVIEW_COUNT);

  const markAllAsRead = () =>
    saveRead([...new Set([...readIds, ...items.map((item) => item.id)])]);

  const markAsRead = (id) => {
    if (!readIds.includes(id)) saveRead([...readIds, id]);
  };

  return (
    <div
      className="notification-center__backdrop"
      style={{
        position: "fixed",
        top: "14px",
        right: "14px",
        bottom: "14px",
        left: "auto",
        zIndex: 2147483000,
        display: "flex",
        justifyContent: "flex-end",
        alignItems: "stretch",
        width: "min(410px, calc(100vw - 28px))",
        height: "auto",
        maxHeight: "calc(100vh - 28px)",
        padding: 0,
        background: "transparent",
        pointerEvents: "none",
      }}
    >
      <aside
        className="notification-center"
        aria-label="Notification center"
        style={{
          position: "relative",
          zIndex: 2147483001,
          pointerEvents: "auto",
          display: "flex",
          flexDirection: "column",
          width: "100%",
          height: "100%",
          minHeight: 0,
          overflow: "hidden",
          backgroundColor: "#f5faff",
          color: "#16487a",
          borderRight: "1px solid #cce2f0",
          boxShadow: "0 20px 45px -12px rgba(13, 46, 79, 0.28)",
        }}
        onClick={(event) => event.stopPropagation()}
      >
        <header className="notification-center__header">
          <div className="notification-center__heading">
            <div className="notification-center__bell" aria-hidden="true">
              <svg
                viewBox="0 0 24 24"
                width="20"
                height="20"
                style={{ width: 20, height: 20, flexShrink: 0 }}
              >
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
            <svg
              viewBox="0 0 24 24"
              width="18"
              height="18"
              aria-hidden="true"
              style={{ width: 18, height: 18, flexShrink: 0 }}
            >
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
        </header>

        <div className="notification-center__tabs" role="tablist" aria-label="Notification filters">
          {tabsWithUuid.map((tab) => (
            <button
              key={tab.uuid}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.label}
              className={`notification-center__tab ${
                activeTab === tab.label ? "is-active" : ""
              }`}
              onClick={() => setActiveTab(tab.label)}
            >
              {tab.label}
              {tab.label === "All" && unreadCount > 0 && (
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
                key={item.uuid ?? item.id}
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
              <strong>
                {loading
                  ? "Loading..."
                  : !userId
                    ? "Please log in"
                    : error
                      ? "Could not load notifications"
                      : "You're all caught up!"}
              </strong>
              <span>
                {error ||
                  (userId
                    ? "No notifications in this category."
                    : "Log in to see your notifications.")}
              </span>
            </div>
          )}
        </div>

        <footer className="notification-center__footer">
          <button
            className="notification-center__mark-read inline-flex items-center gap-2 whitespace-nowrap w-auto h-auto"
            type="button"
            onClick={markAllAsRead}
            disabled={unreadCount === 0}
          >
            <svg
              viewBox="0 0 24 24"
              width="16"
              height="16"
              aria-hidden="true"
              style={{ width: 16, height: 16, flexShrink: 0 }}
            >
              <path d="m5 12 4.5 4.5L19 7" />
            </svg>
            <span>Mark all as read</span>
          </button>

          <button
            className="notification-center__view-all whitespace-nowrap w-auto h-auto"
            type="button"
            disabled={!canToggle}
            onClick={() => (onViewAll ? onViewAll() : setShowAll((v) => !v))}
          >
            {showAll ? "Show fewer" : hiddenCount > 0 ? `View all notifications (${filtered.length})` : "View all notifications"}
            <span aria-hidden="true">{showAll ? "↑" : "→"}</span>
          </button>
        </footer>
      </aside>
    </div>
  );
}