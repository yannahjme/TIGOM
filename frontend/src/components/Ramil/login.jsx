import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Wallet } from "lucide-react";

const API_URL = "http://localhost:3001";

function TigomBrand({ lightText = false }) {
  return (
    <div className="inline-flex items-center gap-3 select-none">
      <span
        style={{ backgroundColor: "#2fd3a0", color: "#0d2e4f" }}
        className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 shadow-xs"
      >
        <Wallet size={22} strokeWidth={2.25} />
      </span>
      <span
        style={{ color: lightText ? "#f5faff" : "#0d2e4f" }}
        className="text-3xl font-extrabold tracking-tight leading-none"
      >
        TIGOM
      </span>
    </div>
  );
}

export default function Login() {
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    email: "",
    password: "",
    remember: true,
  });

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setError("");

    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!formData.email.trim() || !formData.password.trim()) {
      setError("Please enter both your email and password.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: formData.email.trim().toLowerCase(),
          password: formData.password,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setError(data.message || data.error || "Invalid email or password.");
        setLoading(false);
        return;
      }

      const loggedInUser = data.user || data;
      const storage = formData.remember ? localStorage : sessionStorage;

      localStorage.setItem("isLoggedIn", "true");
      localStorage.setItem("tigomUser", JSON.stringify(loggedInUser));
      storage.setItem("tigomUser", JSON.stringify(loggedInUser));

      if (data.token) {
        localStorage.setItem("tigomToken", data.token);
        storage.setItem("tigomToken", data.token);
      }

      navigate("/profile");
    } catch (err) {
      setError("Unable to reach the backend server. Make sure it is running on port 3001.");
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = {
    backgroundColor: "#f5faff",
    borderColor: "#cce2f0",
    color: "#0d2e4f",
  };

  return (
    <div
      style={{ backgroundColor: "#eaf4fa", color: "#16487a" }}
      className="min-h-screen flex flex-col lg:flex-row"
    >
      {/* LEFT SECTION */}
      <div
        style={{ backgroundColor: "#0d2e4f", color: "#f5faff" }}
        className="tigom-dark-panel w-full lg:w-1/2 relative overflow-hidden p-10 lg:p-16 flex flex-col justify-between"
      >
        {/* Circle Background */}
        <div
          style={{ backgroundColor: "#16487a" }}
          className="absolute -top-28 -right-28 w-[500px] h-[500px] rounded-full opacity-55"
        ></div>

        <div className="relative z-10">
          {/* Logo */}
          <div className="mb-14 lg:mb-20">
            <TigomBrand lightText />
          </div>

          {/* Heading */}
          <h2
            style={{ color: "#f5faff" }}
            className="text-4xl lg:text-6xl font-bold leading-tight max-w-xl"
          >
            Know where your allowance goes.
          </h2>

          <p
            style={{ color: "#eaf4fa" }}
            className="mt-6 lg:mt-8 text-lg lg:text-xl leading-relaxed max-w-lg opacity-90"
          >
            A simple tracker for allowance, expenses,
            debt, and savings. Perfect for students
            who want to avoid running out of money
            before Friday.
          </p>

          {/* Steps */}
          <div className="mt-10 lg:mt-16 space-y-5">
            <div className="flex items-center gap-4">
              <div
                style={{ backgroundColor: "#2fd3a0", color: "#0d2e4f" }}
                className="w-10 h-10 rounded-full flex items-center justify-center font-bold shrink-0"
              >
                ✓
              </div>

              <span style={{ color: "#f5faff" }} className="font-semibold text-lg lg:text-xl">
                Create Account
              </span>
            </div>

            <div className="flex items-center gap-4">
              <div
                style={{ backgroundColor: "#f5faff", color: "#0d2e4f" }}
                className="w-10 h-10 rounded-full flex items-center justify-center font-bold shrink-0"
              >
                2
              </div>

              <span style={{ color: "#f5faff" }} className="text-lg lg:text-xl font-bold">
                Log In
              </span>
            </div>

            <div className="flex items-center gap-4 opacity-75">
              <div
                style={{ borderColor: "#f5faff", color: "#f5faff" }}
                className="w-10 h-10 rounded-full border flex items-center justify-center shrink-0"
              >
                3
              </div>

              <span style={{ color: "#eaf4fa" }} className="text-lg lg:text-xl">
                Set Up Profile
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Image */}
        <div className="relative z-10 mt-10 lg:mt-0">
          <img
            src="https://images.unsplash.com/photo-1554224155-8d04cb21cd6c"
            alt="Budget"
            className="w-full h-[240px] lg:h-[280px] object-cover rounded-3xl"
          />

          <p
            style={{ color: "#eaf4fa" }}
            className="mt-4 opacity-90"
          >
            Safe on your device. Export or remove your
            data anytime.
          </p>
        </div>
      </div>

      {/* RIGHT SECTION */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-10">
        <form
          onSubmit={handleSubmit}
          style={{
            backgroundColor: "#f5faff",
            borderColor: "#cce2f0",
          }}
          className="w-full max-w-[550px] border rounded-3xl p-7 sm:p-10 shadow-xs"
        >
          <div className="mb-6">
            <TigomBrand />
          </div>

          {/* Step */}
          <p
            style={{ color: "#16487a" }}
            className="uppercase tracking-[4px] font-bold text-xs sm:text-sm"
          >
            Step 2 of 3
          </p>

          {/* Title */}
          <h1
            style={{ color: "#0d2e4f" }}
            className="text-4xl sm:text-5xl font-bold mt-3 mb-2"
          >
            Log In to TIGOM
          </h1>

          <p
            style={{ color: "#486b8a" }}
            className="text-base sm:text-lg mb-7"
          >
            Welcome back. Your dashboard is ready.
          </p>

          {error && (
            <div
              role="alert"
              style={{
                backgroundColor: "#fef2f2",
                borderColor: "#fecaca",
                color: "#b91c1c",
              }}
              className="border p-4 rounded-2xl mb-6 font-medium text-sm"
            >
              {error}
            </div>
          )}

          {/* Email */}
          <div className="mb-5">
            <label
              style={{ color: "#0d2e4f" }}
              className="block font-semibold mb-2 text-sm"
            >
              Email
            </label>

            <input
              type="email"
              name="email"
              placeholder="john@email.com"
              value={formData.email}
              onChange={handleChange}
              required
              style={inputStyle}
              className="w-full border rounded-2xl p-4 text-sm outline-none focus:ring-2 focus:ring-[#2fd3a0]"
            />
          </div>

          {/* Password */}
          <div className="mb-4">
            <label
              style={{ color: "#0d2e4f" }}
              className="block font-semibold mb-2 text-sm"
            >
              Password
            </label>

            <div className="relative">
              <input
                type={
                  showPassword
                    ? "text"
                    : "password"
                }
                name="password"
                placeholder="********"
                value={formData.password}
                onChange={handleChange}
                required
                style={inputStyle}
                className="w-full border rounded-2xl p-4 pr-12 text-sm outline-none focus:ring-2 focus:ring-[#2fd3a0]"
              />

              <button
                type="button"
                onClick={() =>
                  setShowPassword(!showPassword)
                }
                style={{ color: "#486b8a" }}
                className="absolute right-4 top-1/2 -translate-y-1/2 cursor-pointer"
              >
                {showPassword ? "🙈" : "👁️"}
              </button>
            </div>
          </div>

          {/* Remember Me */}
          <div className="flex justify-between items-center mb-7 text-sm">
            <label
              style={{ color: "#16487a" }}
              className="flex items-center gap-2 cursor-pointer"
            >
              <input
                type="checkbox"
                name="remember"
                checked={formData.remember}
                onChange={handleChange}
                className="accent-[#2fd3a0]"
              />
              Remember Me
            </label>

            <button
              type="button"
              onClick={() => navigate("/forgot-password")}
              style={{ color: "#0d2e4f" }}
              className="font-semibold hover:underline cursor-pointer"
            >
              Forgot Password?
            </button>
          </div>

          {/* LOGIN BUTTON */}
          <button
            type="submit"
            disabled={loading}
            style={{ backgroundColor: "#2fd3a0", color: "#0d2e4f" }}
            className="w-full disabled:opacity-60 py-4 rounded-2xl text-lg sm:text-xl font-bold transition cursor-pointer"
          >
            {loading ? "Logging In..." : "Log In →"}
          </button>

          {/* SIGN UP SECTION */}
          <div className="text-center mt-7">
            <p
              style={{ color: "#486b8a" }}
              className="mb-3 text-sm"
            >
              Don't have an account yet?
            </p>

            <button
              type="button"
              onClick={() => navigate("/signup")}
              style={{
                backgroundColor: "#e1eff8",
                borderColor: "#16487a",
                color: "#0d2e4f",
              }}
              className="w-full border-2 font-semibold py-3.5 rounded-2xl hover:bg-[#d6f7ec] transition cursor-pointer"
            >
              Create Account
            </button>
          </div>

          {/* Footer */}
          <p
            style={{ color: "#486b8a" }}
            className="text-center text-xs sm:text-sm mt-8 leading-relaxed"
          >
            Connected to TIGOM backend API. Your account
            and financial data are stored in SQLite.
          </p>
        </form>
      </div>
    </div>
  );
}