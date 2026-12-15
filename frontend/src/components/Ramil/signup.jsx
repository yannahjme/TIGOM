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

export default function Signup() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    fullname: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });

    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (
      !formData.fullname.trim() ||
      !formData.email.trim() ||
      !formData.password ||
      !formData.confirmPassword
    ) {
      setError("Please fill in all fields.");
      return;
    }

    if (formData.password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/auth/signup`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fullname: formData.fullname.trim(),
          email: formData.email.trim().toLowerCase(),
          password: formData.password,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setError(data.message || data.error || "Unable to create account.");
        setLoading(false);
        return;
      }

      navigate("/login");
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
            Start tracking your allowance today.
          </h2>

          <p
            style={{ color: "#eaf4fa" }}
            className="mt-6 lg:mt-8 text-lg lg:text-xl leading-relaxed max-w-lg opacity-90"
          >
            Create an account and begin managing
            your allowance, expenses, debt,
            and savings goals.
          </p>

          {/* Steps */}
          <div className="mt-10 lg:mt-16 space-y-5">
            <div className="flex items-center gap-4">
              <div
                style={{ backgroundColor: "#f5faff", color: "#0d2e4f" }}
                className="w-10 h-10 rounded-full font-bold flex items-center justify-center shrink-0"
              >
                1
              </div>

              <span style={{ color: "#f5faff" }} className="font-bold text-lg lg:text-xl">
                Create Account
              </span>
            </div>

            <div className="flex items-center gap-4 opacity-75">
              <div
                style={{ borderColor: "#f5faff", color: "#f5faff" }}
                className="w-10 h-10 rounded-full border flex items-center justify-center shrink-0"
              >
                2
              </div>

              <span style={{ color: "#eaf4fa" }} className="text-lg lg:text-xl">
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
            src="https://images.unsplash.com/photo-1554224155-6726b3ff858f"
            alt="Budget Planning"
            className="w-full h-[240px] lg:h-[280px] object-cover rounded-3xl"
          />

          <p
            style={{ color: "#eaf4fa" }}
            className="mt-4 opacity-90"
          >
            Secure on your device. Export or remove
            your data whenever you want.
          </p>
        </div>
      </div>

      {/* RIGHT SECTION */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-10">
        <div
          style={{
            backgroundColor: "#f5faff",
            borderColor: "#cce2f0",
          }}
          className="w-full max-w-[550px] border rounded-3xl p-7 sm:p-10 shadow-xs"
        >
          <div className="mb-6">
            <TigomBrand />
          </div>

          <p
            style={{ color: "#16487a" }}
            className="uppercase tracking-[4px] font-bold text-xs sm:text-sm"
          >
            Step 1 of 3
          </p>

          <h1
            style={{ color: "#0d2e4f" }}
            className="text-4xl sm:text-5xl font-bold mt-3 mb-2"
          >
            Create Account
          </h1>

          <p
            style={{ color: "#486b8a" }}
            className="text-base sm:text-lg mb-7"
          >
            Join TIGOM and start your financial
            tracking journey today.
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

          <form onSubmit={handleSubmit}>
            {/* Full Name */}
            <div className="mb-5">
              <label
                style={{ color: "#0d2e4f" }}
                className="block font-semibold mb-2 text-sm"
              >
                Full Name
              </label>

              <input
                type="text"
                name="fullname"
                value={formData.fullname}
                onChange={handleChange}
                placeholder="John Doe"
                style={inputStyle}
                className="w-full border rounded-2xl p-4 text-sm focus:ring-2 focus:ring-[#2fd3a0] outline-none"
              />
            </div>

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
                value={formData.email}
                onChange={handleChange}
                placeholder="john@email.com"
                style={inputStyle}
                className="w-full border rounded-2xl p-4 text-sm focus:ring-2 focus:ring-[#2fd3a0] outline-none"
              />
            </div>

            {/* Password */}
            <div className="mb-5">
              <label
                style={{ color: "#0d2e4f" }}
                className="block font-semibold mb-2 text-sm"
              >
                Password
              </label>

              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Minimum 6 characters"
                style={inputStyle}
                className="w-full border rounded-2xl p-4 text-sm focus:ring-2 focus:ring-[#2fd3a0] outline-none"
              />
            </div>

            {/* Confirm Password */}
            <div className="mb-6">
              <label
                style={{ color: "#0d2e4f" }}
                className="block font-semibold mb-2 text-sm"
              >
                Confirm Password
              </label>

              <input
                type="password"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="Re-enter password"
                style={inputStyle}
                className="w-full border rounded-2xl p-4 text-sm focus:ring-2 focus:ring-[#2fd3a0] outline-none"
              />
            </div>

            {/* CREATE ACCOUNT BUTTON */}
            <button
              type="submit"
              disabled={loading}
              style={{ backgroundColor: "#2fd3a0", color: "#0d2e4f" }}
              className="w-full disabled:opacity-60 transition py-4 rounded-2xl font-bold text-lg sm:text-xl cursor-pointer"
            >
              {loading ? "Creating Account..." : "Create Account →"}
            </button>
          </form>

          {/* LOGIN SECTION */}
          <div className="text-center mt-7">
            <p
              style={{ color: "#486b8a" }}
              className="mb-3 text-sm"
            >
              Already have an account?
            </p>

            <button
              type="button"
              onClick={() => navigate("/login")}
              style={{
                backgroundColor: "#e1eff8",
                borderColor: "#16487a",
                color: "#0d2e4f",
              }}
              className="w-full border-2 hover:bg-[#d6f7ec] transition font-semibold py-3.5 rounded-2xl cursor-pointer"
            >
              Log In
            </button>
          </div>

          {/* Footer */}
          <p
            style={{ color: "#486b8a" }}
            className="text-center text-xs sm:text-sm mt-8 leading-relaxed"
          >
            By creating an account, you agree to use
            TIGOM responsibly. Your account is saved
            to the TIGOM SQLite database.
          </p>
        </div>
      </div>
    </div>
  );
}