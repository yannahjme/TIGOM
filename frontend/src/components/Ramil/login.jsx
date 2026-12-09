import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

const API_URL = "http://localhost:3001";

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

  return (
    <div className="min-h-screen flex bg-[#F8F8F5]">
      {/* LEFT SECTION */}
      <div className="w-1/2 bg-[#006241] relative overflow-hidden text-white p-16 flex flex-col justify-between">
        {/* Circle Background */}
        <div className="absolute -top-28 -right-28 w-[500px] h-[500px] rounded-full bg-green-800 opacity-40"></div>

        <div className="relative z-10">
          {/* Logo */}
          <div className="flex items-center gap-4 mb-20">
            <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center text-xl">
              💰
            </div>

            <h1 className="text-4xl font-bold">
              TIGOM
            </h1>
          </div>

          {/* Heading */}
          <h2 className="text-6xl font-bold leading-tight max-w-xl">
            Know where your allowance goes.
          </h2>

          <p className="mt-8 text-xl text-green-100 leading-relaxed max-w-lg">
            A simple tracker for allowance, expenses,
            debt, and savings. Perfect for students
            who want to avoid running out of money
            before Friday.
          </p>

          {/* Steps */}
          <div className="mt-16 space-y-6">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-green-500 flex items-center justify-center">
                ✓
              </div>

              <span className="font-semibold text-xl">
                Create Account
              </span>
            </div>

            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-white text-[#006241] flex items-center justify-center font-bold">
                2
              </div>

              <span className="text-xl font-bold">
                Log In
              </span>
            </div>

            <div className="flex items-center gap-4 opacity-70">
              <div className="w-10 h-10 rounded-full border border-white flex items-center justify-center">
                3
              </div>

              <span className="text-xl">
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

          <p className="mt-4 text-green-100">
            Safe on your device. Export or remove your
            data anytime.
          </p>
        </div>
      </div>

      {/* RIGHT SECTION */}
      <div className="w-1/2 flex items-center justify-center">
        <form
          onSubmit={handleSubmit}
          className="w-[550px]"
        >
          {/* Step */}
          <p className="uppercase tracking-[4px] text-green-700 font-semibold text-sm">
            Step 2 of 3
          </p>

          {/* Title */}
          <h1 className="text-5xl font-bold mt-4 mb-3">
            Log In to TIGOM
          </h1>

          <p className="text-gray-500 text-lg mb-8">
            Welcome back. Your dashboard is ready.
          </p>

          {error && (
            <div className="bg-red-100 text-red-700 p-4 rounded-2xl mb-6 font-medium">
              {error}
            </div>
          )}

          {/* Email */}
          <div className="mb-6">
            <label className="block font-semibold mb-2">
              Email
            </label>

            <input
              type="email"
              name="email"
              placeholder="john@email.com"
              value={formData.email}
              onChange={handleChange}
              required
              className="w-full border border-gray-300 rounded-2xl p-4 outline-none focus:ring-2 focus:ring-green-700"
            />
          </div>

          {/* Password */}
          <div className="mb-4">
            <label className="block font-semibold mb-2">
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
                className="w-full border border-gray-300 rounded-2xl p-4 outline-none focus:ring-2 focus:ring-green-700"
              />

              <button
                type="button"
                onClick={() =>
                  setShowPassword(!showPassword)
                }
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500"
              >
                {showPassword ? "🙈" : "👁️"}
              </button>
            </div>
          </div>

          {/* Remember Me */}
          <div className="flex justify-between items-center mb-8">
            <label className="flex items-center gap-2 text-gray-600">
              <input
                type="checkbox"
                name="remember"
                checked={formData.remember}
                onChange={handleChange}
                className="accent-green-700"
              />
              Remember Me
            </label>

            <button
              type="button"
              onClick={() => navigate("/forgot-password")}
              className="font-semibold text-green-700 hover:underline"
            >
              Forgot Password?
            </button>
          </div>

          {/* LOGIN BUTTON */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-green-700 hover:bg-green-800 disabled:opacity-60 text-white py-4 rounded-2xl text-xl font-bold transition"
          >
            {loading ? "Logging In..." : "Log In →"}
          </button>

          {/* SIGN UP SECTION */}
          <div className="text-center mt-8">
            <p className="text-gray-600 mb-4">
              Don't have an account yet?
            </p>

            <button
              type="button"
              onClick={() => navigate("/signup")}
              className="w-full border-2 border-green-700 text-green-700 font-semibold py-4 rounded-2xl hover:bg-green-700 hover:text-white transition"
            >
              Create Account
            </button>
          </div>

          {/* Already Account */}
          <div className="text-center mt-6">
            <p className="text-gray-500">
              Already registered?
              <button
                type="button"
                onClick={() => navigate("/login")}
                className="ml-2 text-green-700 font-semibold hover:underline"
              >
                Log In
              </button>
            </p>
          </div>

          {/* Footer */}
          <p className="text-center text-sm text-gray-400 mt-10 leading-relaxed">
            Connected to TIGOM backend API. Your account
            and financial data are stored in SQLite.
          </p>
        </form>
      </div>
    </div>
  );
}