import React, { useState, useEffect, useCallback } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";
import { Bell, ChevronLeft } from "lucide-react";
import { api, getUserId, onDataChanged } from "./lib/api";

// Ramil - Authentication, Profile, Add Expense & Debt Tracker
import Login from "./components/Ramil/login";
import Signup from "./components/Ramil/signup";
import ForgotPassword from "./components/Ramil/forgotpassword";
import PasswordReset from "./components/Ramil/password reset";
import Profile from "./components/Ramil/profile";
import AccountOverview from "./components/Ramil/accountoverview";
import NavigationBar from "./components/Ramil/navigationbar";
import AddExpense from "./components/Ramil/addexpense";
import DebtTracker from "./components/Ramil/debttracker";

// Von - Wishlist, Reports & Analytics, Settings
import Wishlist from "./components/Von/Wishlist";
import Analytics from "./components/Von/Reports&analytics/analytics";
import Settings from "./components/Von/settings";

// Pauline & Cj Pages
import Dashboard from "./pages/Pauline/Dashboard";
import NotificationCenter, {
  buildNotifications,
} from "./pages/Cj/NotificationCenter";
import Transactions from "./pages/Cj/Transactions";
import CategoryBudgetCard from "./pages/Cj/CategoryBudgetCard";

// Categories
import Categories from "./pages/Pauline/Categories";

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error("App render error:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return React.createElement(
        "div",
        {
          style: {
            backgroundColor: "#fef2f2",
            color: "#b91c1c",
          },
          className: "min-h-screen p-6 font-mono",
        },
        React.createElement(
          "h2",
          { className: "text-lg font-bold mb-2" },
          "Component Render Error"
        ),
        React.createElement(
          "pre",
          { className: "whitespace-pre-wrap text-sm" },
          this.state.error?.message || String(this.state.error)
        )
      );
    }
    return this.props.children;
  }
}

function NotificationsRouteRedirect({ onOpen }) {
  useEffect(() => {
    onOpen();
  }, [onOpen]);

  return React.createElement(Navigate, { to: "/dashboard", replace: true });
}

function RightNotificationEdge({ isOpen, unreadCount, onToggle }) {
  return React.createElement(
    "button",
    {
      type: "button",
      onClick: onToggle,
      "aria-label": isOpen
        ? "Close notifications panel"
        : "Open notifications panel",
      "aria-expanded": isOpen,
      title: isOpen ? "Close Notifications" : "Pull out Notifications",
      style: {
        position: "fixed",
        right: isOpen ? "min(410px, calc(100vw - 14px))" : "0px",
        top: "50%",
        transform: "translateY(-50%)",
        zIndex: 10001,
        transition: "right 200ms ease, background-color 160ms ease",
        backgroundColor: "#f5faff",
        borderColor: "#cce2f0",
        color: "#0d2e4f",
      },
      className:
        "flex flex-col items-center gap-2 py-3.5 px-2 rounded-l-2xl border border-r-0 shadow-lg hover:brightness-98 cursor-pointer select-none",
    },
    React.createElement(ChevronLeft, {
      size: 15,
      style: { color: "#16487a" },
      className: `transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`,
    }),
    React.createElement(
      "div",
      { className: "relative flex items-center justify-center" },
      React.createElement(Bell, { size: 19, style: { color: "#16487a" } }),
      unreadCount > 0 &&
        React.createElement(
          "span",
          {
            style: {
              backgroundColor: "#2fd3a0",
              color: "#0d2e4f",
            },
            className:
              "absolute -top-2 -right-2 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center leading-none",
          },
          unreadCount > 99 ? "99+" : unreadCount
        )
    ),
    React.createElement(
      "span",
      {
        style: { writingMode: "vertical-rl", color: "#486b8a" },
        className: "text-[10px] font-bold tracking-wider uppercase",
      },
      "Alerts"
    )
  );
}

function AppContent() {
  const location = useLocation();
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const authPages = [
    "/",
    "/login",
    "/signup",
    "/forgot-password",
    "/reset-password",
  ];

  const hideNavbar = authPages.includes(location.pathname);

  const refreshUnreadCount = useCallback(async () => {
    const userId = getUserId();
    if (!userId) {
      setUnreadCount(0);
      return;
    }
    try {
      const dashboard = await api(`/api/dashboard/${userId}`);
      const wishlist = await api(`/api/wishlist/${userId}`).catch(() => []);
      const built = buildNotifications(dashboard, wishlist);
      let readIds = [];
      try {
        const raw = localStorage.getItem(`tigom_read_notifications_v1_${userId}`);
        const parsed = raw ? JSON.parse(raw) : [];
        readIds = Array.isArray(parsed) ? parsed : [];
      } catch {
        readIds = [];
      }
      setUnreadCount(built.filter((item) => !readIds.includes(item.id)).length);
    } catch {
      // Keep current badge count if request fails
    }
  }, []);

  useEffect(() => {
    if (hideNavbar) return undefined;
    refreshUnreadCount();
    const unsubscribe = onDataChanged(refreshUnreadCount);
    const onStorage = () => refreshUnreadCount();
    window.addEventListener("storage", onStorage);
    return () => {
      unsubscribe();
      window.removeEventListener("storage", onStorage);
    };
  }, [hideNavbar, refreshUnreadCount, isNotificationsOpen]);

  const handleOpenNotifications = useCallback(() => {
    setIsNotificationsOpen(true);
  }, []);

  const handleCloseNotifications = useCallback(() => {
    setIsNotificationsOpen(false);
    refreshUnreadCount();
  }, [refreshUnreadCount]);

  const handleToggleNotifications = useCallback(() => {
    setIsNotificationsOpen((prev) => {
      const next = !prev;
      if (!next) refreshUnreadCount();
      return next;
    });
  }, [refreshUnreadCount]);

  return React.createElement(
    "div",
    {
      style: { backgroundColor: "#eaf4fa" },
      className: hideNavbar
        ? "min-h-screen"
        : "min-h-screen flex items-start relative",
    },
    !hideNavbar && React.createElement(NavigationBar),
    React.createElement(
      "main",
      { className: hideNavbar ? "w-full" : "flex-1 min-w-0" },
      React.createElement(
        Routes,
        null,
        // Authentication
        React.createElement(Route, {
          path: "/",
          element: React.createElement(Login),
        }),
        React.createElement(Route, {
          path: "/login",
          element: React.createElement(Login),
        }),
        React.createElement(Route, {
          path: "/signup",
          element: React.createElement(Signup),
        }),
        React.createElement(Route, {
          path: "/forgot-password",
          element: React.createElement(ForgotPassword),
        }),
        React.createElement(Route, {
          path: "/reset-password",
          element: React.createElement(PasswordReset),
        }),

        // Main App Pages
        React.createElement(Route, {
          path: "/dashboard",
          element: React.createElement(Dashboard),
        }),
        React.createElement(Route, {
          path: "/profile",
          element: React.createElement(Profile, {
            onOpenNotifications: handleOpenNotifications,
          }),
        }),
        React.createElement(Route, {
          path: "/account-overview",
          element: React.createElement(AccountOverview),
        }),
        React.createElement(Route, {
          path: "/notifications",
          element: React.createElement(NotificationsRouteRedirect, {
            onOpen: handleOpenNotifications,
          }),
        }),

        // Ramil's Modules
        React.createElement(Route, {
          path: "/add-expense",
          element: React.createElement(AddExpense),
        }),
        React.createElement(Route, {
          path: "/debt-tracker",
          element: React.createElement(DebtTracker),
        }),

        // Von's Pages
        React.createElement(Route, {
          path: "/wishlist",
          element: React.createElement(Wishlist),
        }),
        React.createElement(Route, {
          path: "/savings",
          element: React.createElement(Wishlist),
        }),
        React.createElement(Route, {
          path: "/analytics",
          element: React.createElement(Analytics),
        }),
        React.createElement(Route, {
          path: "/settings",
          element: React.createElement(Settings),
        }),

        // Cj's Pages & Remaining Sidebar Routes
        React.createElement(Route, {
          path: "/transactions",
          element: React.createElement(Transactions),
        }),
        React.createElement(Route, {
          path: "/budget-management",
          element: React.createElement(CategoryBudgetCard),
        }),
        React.createElement(Route, {
          path: "/categories",
          element: React.createElement(Categories),
        }),

        // Fallback
        React.createElement(Route, {
          path: "*",
          element: React.createElement(Navigate, { to: "/", replace: true }),
        })
      )
    ),

    // Independent right-edge pull tab + slide-over NotificationCenter on every page
    !hideNavbar &&
      React.createElement(RightNotificationEdge, {
        isOpen: isNotificationsOpen,
        unreadCount,
        onToggle: handleToggleNotifications,
      }),

    !hideNavbar &&
      isNotificationsOpen &&
      React.createElement(NotificationCenter, {
        onClose: handleCloseNotifications,
        onCloseNotification: handleCloseNotifications,
      })
  );
}

export default function App() {
  return React.createElement(
    ErrorBoundary,
    null,
    React.createElement(BrowserRouter, null, React.createElement(AppContent))
  );
}