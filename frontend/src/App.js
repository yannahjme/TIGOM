import React from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";

import Login from "./components/Ramil/login";
import Signup from "./components/Ramil/signup";
import ForgotPassword from "./components/Ramil/forgotpassword";
import PasswordReset from "./components/Ramil/password reset";
import Profile from "./components/Ramil/profile";
import AccountOverview from "./components/Ramil/accountoverview";
import NavigationBar from "./components/Ramil/navigationbar";

import Dashboard from "./pages/Pauline/Dashboard";
import NotificationCenter from "./pages/Cj/NotificationCenter";

function AppContent() {
  const location = useLocation();

  const authPages = [
    "/",
    "/login",
    "/signup",
    "/forgot-password",
    "/reset-password",
  ];

  const hideNavbar = authPages.includes(location.pathname);

  return React.createElement(
    "div",
    { className: "min-h-screen bg-gray-50 flex" },
    !hideNavbar && React.createElement(NavigationBar),
    React.createElement(
      "div",
      { className: "flex-1 min-w-0" },
      React.createElement(
        Routes,
        null,
        React.createElement(Route, { path: "/", element: React.createElement(Login) }),
        React.createElement(Route, { path: "/login", element: React.createElement(Login) }),
        React.createElement(Route, { path: "/signup", element: React.createElement(Signup) }),
        React.createElement(Route, {
          path: "/forgot-password",
          element: React.createElement(ForgotPassword),
        }),
        React.createElement(Route, {
          path: "/reset-password",
          element: React.createElement(PasswordReset),
        }),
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
          element: React.createElement(NotificationCenter),
        }),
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
    BrowserRouter,
    null,
    React.createElement(AppContent)
  );
}