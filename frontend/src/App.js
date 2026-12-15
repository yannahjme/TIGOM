import React from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
  useNavigate,
} from "react-router-dom";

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
import NotificationCenter from "./pages/Cj/NotificationCenter";

function ModulePage({ title, description }) {
  const navigate = useNavigate();

  return React.createElement(
    "div",
    { className: "min-h-screen bg-[#F7F8F5] text-gray-900 px-8 py-7" },
    React.createElement(
      "div",
      {
        className:
          "max-w-5xl mx-auto bg-white border border-gray-200/80 rounded-2xl p-6",
      },
      React.createElement(
        "p",
        {
          className:
            "uppercase tracking-[0.2em] text-xs font-semibold text-[#006241]",
        },
        "TIGOM"
      ),
      React.createElement(
        "h1",
        { className: "text-3xl font-bold mt-1" },
        title
      ),
      React.createElement(
        "p",
        { className: "text-sm text-gray-500 mt-2" },
        description
      ),
      React.createElement(
        "button",
        {
          type: "button",
          onClick: () => navigate("/dashboard"),
          className:
            "mt-5 px-4 py-2 rounded-xl bg-[#006241] hover:bg-[#004f34] text-white text-sm font-semibold transition",
        },
        "← Back to Dashboard"
      )
    )
  );
}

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
        { className: "min-h-screen bg-red-50 text-red-900 p-6 font-mono" },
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

function AppContent() {
  const location = useLocation();
  const navigate = useNavigate();

  const authPages = [
    "/",
    "/login",
    "/signup",
    "/forgot-password",
    "/reset-password",
  ];

  const hideNavbar = authPages.includes(location.pathname);

  const handleCloseNotifications = () => {
    navigate("/dashboard");
  };

  return React.createElement(
    "div",
    {
      className: hideNavbar
        ? "min-h-screen bg-gray-50"
        : "min-h-screen flex items-start bg-gray-50",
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
          element: React.createElement(Profile),
        }),
        React.createElement(Route, {
          path: "/account-overview",
          element: React.createElement(AccountOverview),
        }),
        React.createElement(Route, {
          path: "/notifications",
          element: React.createElement(NotificationCenter, {
            onClose: handleCloseNotifications,
            onCloseNotification: handleCloseNotifications,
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

        // Remaining Sidebar Routes
        React.createElement(Route, {
          path: "/categories",
          element: React.createElement(ModulePage, {
            title: "Categories",
            description: "Manage spending categories and limits.",
          }),
        }),
        React.createElement(Route, {
          path: "/transactions",
          element: React.createElement(ModulePage, {
            title: "Transaction History",
            description: "View your past expenses and income records.",
          }),
        }),
        React.createElement(Route, {
          path: "/budget-management",
          element: React.createElement(ModulePage, {
            title: "Allowance & Budget",
            description: "Manage your daily allowance and monthly budget.",
          }),
        }),

        // Fallback
        React.createElement(Route, {
          path: "*",
          element: React.createElement(Navigate, { to: "/", replace: true }),
        })
      )
    )
  );
}

export default function App() {
  return React.createElement(
    ErrorBoundary,
    null,
    React.createElement(BrowserRouter, null, React.createElement(AppContent))
  );
}