import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { loadSavedAvatar, saveAvatarForUser } from "../../utils/avatarStorage";

const API_URL = "http://localhost:3001";

function TigomLogoMark() {
  return (
    <div
      aria-hidden="true"
      className="w-12 h-12 rounded-2xl bg-[#2fd3a0] flex items-center justify-center shadow-sm shrink-0"
    >
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M4.5 7.5C4.5 6.39543 5.39543 5.5 6.5 5.5H17.5C18.6046 5.5 19.5 6.39543 19.5 7.5V16.5C19.5 17.6046 18.6046 18.5 17.5 18.5H6.5C5.39543 18.5 4.5 17.6046 4.5 16.5V7.5Z"
          stroke="#0d2e4f"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M4.5 8.5H19.5"
          stroke="#0d2e4f"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M15.5 11.5H19.5V14.5H15.5C14.6716 14.5 14 13.8284 14 13C14 12.1716 14.6716 11.5 15.5 11.5Z"
          fill="#2fd3a0"
          stroke="#0d2e4f"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        <circle cx="16.2" cy="13" r="0.9" fill="#0d2e4f" />
      </svg>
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

      const rawUser = data.user || data;
      const savedAvatar =
        rawUser?.avatar || rawUser?.avatar_url || loadSavedAvatar(rawUser) || "";
      const loggedInUser = {
        ...rawUser,
        avatar: savedAvatar,
        avatar_url: savedAvatar,
      };

      if (savedAvatar) {
        saveAvatarForUser(loggedInUser, savedAvatar);
      }

      const storage = formData.remember ? localStorage : sessionStorage;
      localStorage.setItem("isLoggedIn", "true");
      storage.setItem("tigomUser", JSON.stringify(loggedInUser));
      if (formData.remember) {
        sessionStorage.removeItem("tigomUser");
      } else {
        localStorage.removeItem("tigomUser");
      }

      if (data.token) {
        storage.setItem("tigomToken", data.token);
        if (formData.remember) {
          localStorage.setItem("tigomToken", data.token);
        } else {
          localStorage.removeItem("tigomToken");
        }
      }

      navigate("/profile");
    } catch (err) {
      setError("Unable to reach the backend server. Make sure it is running on port 3001.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-[#eaf4fa]">
      {/* LEFT SECTION */}
      <div className="tigom-dark-panel w-1/2 bg-[#0d2e4f] relative overflow-hidden text-[#f5faff] p-16 flex flex-col justify-between">
        {/* Circle Background */}
        <div className="absolute -top-28 -right-28 w-[500px] h-[500px] rounded-full bg-[#16487a] opacity-55"></div>

        <div className="relative z-10">
          {/* Logo */}
          <div className="flex items-center gap-4 mb-20">
            <TigomLogoMark />

            <h1 className="text-4xl font-bold text-[#f5faff]">
              TIGOM
            </h1>
          </div>

          {/* Heading */}
          <h2 className="text-6xl font-bold leading-tight max-w-xl text-[#f5faff]">
            Know where your allowance goes.
          </h2>

          <p className="mt-8 text-xl text-[#eaf4fa]/90 leading-relaxed max-w-lg">
            A simple tracker for allowance, expenses,
            debt, and savings. Perfect for students
            who want to avoid running out of money
            before Friday.
          </p>

          {/* Steps */}
          <div className="mt-16 space-y-6">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-[#2fd3a0] text-[#0d2e4f] flex items-center justify-center font-bold">
                ✓
              </div>

              <span className="font-semibold text-xl text-[#f5faff]">
                Create Account
              </span>
            </div>

            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-[#f5faff] text-[#0d2e4f] flex items-center justify-center font-bold">
                2
              </div>

              <span className="text-xl font-bold text-[#f5faff]">
                Log In
              </span>
            </div>

            <div className="flex items-center gap-4 opacity-75">
              <div className="w-10 h-10 rounded-full border border-[#f5faff] text-[#f5faff] flex items-center justify-center">
                3
              </div>

              <span className="text-xl text-[#eaf4fa]">
                Set Up Profile
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Image */}
        <div className="relative z-10">
          <img
            src="https://images.unsplash.com/photo-1554224155-8d04cb21cd6c"
            alt="Budget"
            className="w-full h-[280px] object-cover rounded-3xl"
          />

          <p className="mt-4 text-[#eaf4fa]/90">
            Safe on your device. Export or remove your
            data anytime.
          </p>
        </div>
      </div>

      {/* RIGHT SECTION */}
      <div className="w-1/2 flex items-center justify-center p-8">
        <form
          onSubmit={handleSubmit}
          className="w-[550px] bg-[#f5faff] border border-[#cce2f0] rounded-3xl p-10 shadow-xs"
        >
          {/* Step */}
          <p className="uppercase tracking-[4px] text-[#16487a] font-semibold text-sm">
            Step 2 of 3
          </p>

          {/* Title */}
          <h1 className="text-5xl font-bold text-[#0d2e4f] mt-4 mb-3">
            Log In to TIGOM
          </h1>

          <p className="text-[#486b8a] text-lg mb-8">
            Welcome back. Your dashboard is ready.
          </p>

          {error && (
            <div className="bg-[#fef2f2] border border-[#fecaca] text-[#b91c1c] p-4 rounded-2xl mb-6 font-medium">
              {error}
            </div>
          )}

          {/* Email */}
          <div className="mb-6">
            <label className="block font-semibold text-[#0d2e4f] mb-2">
              Email
            </label>

            <input
              type="email"
              name="email"
              placeholder="john@email.com"
              value={formData.email}
              onChange={handleChange}
              required
              className="w-full border border-[#cce2f0] bg-[#f5faff] text-[#0d2e4f] rounded-2xl p-4 outline-none focus:ring-2 focus:ring-[#2fd3a0]"
            />
          </div>

          {/* Password */}
          <div className="mb-4">
            <label className="block font-semibold text-[#0d2e4f] mb-2">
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
                placeholder="******"
                value={formData.password}
                onChange={handleChange}
                required
                className="w-full border border-[#cce2f0] bg-[#f5faff] text-[#0d2e4f] rounded-2xl p-4 outline-none focus:ring-2 focus:ring-[#2fd3a0]"
              />

              <button
                type="button"
                onClick={() =>
                  setShowPassword(!showPassword)
                }
                className="absolute right-4 top-1/2 -translate-y-1/2 text-[#486b8a]"
              >
                {showPassword ? "🙈" : "👁️"}
              </button>
            </div>
          </div>

          {/* Remember Me */}
          <div className="flex justify-between items-center mb-8">
            <label className="flex items-center gap-2 text-[#16487a]">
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
              className="font-semibold text-[#0d2e4f] hover:underline"
            >
              Forgot Password?
            </button>
          </div>

          {/* LOGIN BUTTON */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#2fd3a0] hover:bg-[#24c090] disabled:opacity-60 text-[#0d2e4f] py-4 rounded-2xl text-xl font-bold transition"
          >
            {loading ? "Logging In..." : "Log In →"}
          </button>

          {/* SIGN UP SECTION */}
          <div className="text-center mt-8">
            <p className="text-[#486b8a] mb-4">
              Don't have an account yet?
            </p>

            <button
              type="button"
              onClick={() => navigate("/signup")}
              className="w-full bg-[#e1eff8] border-2 border-[#16487a] text-[#0d2e4f] font-semibold py-4 rounded-2xl hover:bg-[#d6f7ec] transition"
            >
              Create Account
            </button>
          </div>

          {/* Already Account */}
          <div className="text-center mt-6">
            <p className="text-[#486b8a]">
              Already registered?
              <button
                type="button"
                onClick={() => navigate("/login")}
                className="ml-2 text-[#0d2e4f] font-semibold hover:underline"
              >
                Log In
              </button>
            </p>
          </div>

          {/* Footer */}
          <p className="text-center text-sm text-[#486b8a] mt-10 leading-relaxed">
            Connected to TIGOM backend API. Your account
            and financial data are stored in SQLite.
          </p>
        </form>
      </div>
    </div>
  );
}