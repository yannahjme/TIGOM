import React from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";

// Ramil - Authentication & Profile
import Login from "./components/Ramil/login";
import Signup from "./components/Ramil/signup";
import ForgotPassword from "./components/Ramil/forgotpassword";
import PasswordReset from "./components/Ramil/password reset";
import Profile from "./components/Ramil/profile";
import AccountOverview from "./components/Ramil/accountoverview";
import NavigationBar from "./components/Ramil/navigationbar";

// Pauline & Cj Pages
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

  return (
    <div className="min-h-screen bg-gray-50">
      {!hideNavbar && <NavigationBar />}

      <Routes>
        {/* Authentication */}
        <Route path="/" element={<Login />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<PasswordReset />} />

        {/* Main App Pages */}
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/account-overview" element={<AccountOverview />} />
        <Route path="/notifications" element={<NotificationCenter />} />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}