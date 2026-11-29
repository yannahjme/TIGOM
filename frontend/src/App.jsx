import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./components/Ramil/login";
import Signup from "./components/Ramil/signup";
import Profile from "./components/Ramil/profile";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}