import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./components/Ramil/login";
import Signup from "./components/Ramil/signup";
import Profile from "./components/Ramil/profile";
import Dashboard from "./pages/Pauline/Dashboard";
import NotificationCenter from "./pages/Cj/NotificationCenter";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/notifications" element={<NotificationCenter />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}