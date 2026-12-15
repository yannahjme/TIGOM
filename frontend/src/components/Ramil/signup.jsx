import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { uuidv4 } from "../../utils/uuid";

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
          uuid: uuidv4(),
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

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#eaf4fa]">
      {/* LEFT SECTION */}
      <div className="tigom-dark-panel w-full lg:w-1/2 bg-[#0d2e4f] relative overflow-hidden text-[#f5faff] p-8 lg:p-10 flex flex-col justify-center gap-7">
        {/* Circle Background */}
        <div className="absolute -top-28 -right-28 w-[420px] h-[420px] rounded-full bg-[#16487a] opacity-55"></div>

        <div className="relative z-10">
          {/* Logo */}
          <div className="flex items-center gap-3 mb-6 lg:mb-8">
            <TigomLogoMark />

            <h1 className="text-3xl font-bold text-[#f5faff]">
              TIGOM
            </h1>
          </div>

          {/* Heading */}
          <h2 className="text-3xl lg:text-4xl font-bold leading-tight max-w-lg text-[#f5faff]">
            Start tracking your allowance today.
          </h2>

          <p className="mt-3 lg:mt-4 text-sm lg:text-base text-[#eaf4fa]/90 leading-relaxed max-w-md">
            Create an account and begin managing
            your allowance, expenses, debt,
            and savings goals.
          </p>

          {/* Steps */}
          <div className="mt-6 lg:mt-8 space-y-3">
            <div className="flex items-center gap-3.5">
              <div className="w-8 h-8 rounded-full bg-[#f5faff] text-[#0d2e4f] text-sm font-bold flex items-center justify-center shrink-0">
                1
              </div>

              <span className="font-bold text-base text-[#f5faff]">
                Create Account
              </span>
            </div>

            <div className="flex items-center gap-3.5 opacity-80">
              <div className="w-8 h-8 rounded-full border border-[#f5faff] text-[#f5faff] text-sm flex items-center justify-center shrink-0">
                2
              </div>

              <span className="text-base text-[#eaf4fa]">
                Log In
              </span>
            </div>

            <div className="flex items-center gap-3.5 opacity-80">
              <div className="w-8 h-8 rounded-full border border-[#f5faff] text-[#f5faff] text-sm flex items-center justify-center shrink-0">
                3
              </div>

              <span className="text-base text-[#eaf4fa]">
                Set Up Profile
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Image */}
        <div className="relative z-10">
          <img
            src="https://images.unsplash.com/photo-1554224155-6726b3ff858f"
            alt="Budget Planning"
            className="w-full h-[170px] lg:h-[195px] object-cover rounded-2xl"
          />

          <p className="mt-3 text-sm text-[#eaf4fa]/90">
            Secure on your device. Export or remove
            your data whenever you want.
          </p>
        </div>
      </div>

      {/* RIGHT SECTION */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-5 sm:p-8">
        <div className="w-full max-w-[480px] bg-[#f5faff] border border-[#cce2f0] rounded-3xl p-6 sm:p-8 shadow-xs">
          <div className="flex items-center gap-3 mb-4 lg:hidden">
            <TigomLogoMark />
            <span className="text-2xl font-bold text-[#0d2e4f]">TIGOM</span>
          </div>

          <p className="uppercase tracking-[3px] text-[#16487a] font-bold text-xs">
            Step 1 of 3
          </p>

          <h1 className="text-3xl sm:text-4xl font-bold text-[#0d2e4f] mt-2 mb-1.5">
            Create Account
          </h1>

          <p className="text-[#486b8a] text-sm sm:text-base mb-5">
            Join TIGOM and start your financial
            tracking journey today.
          </p>

          {error && (
            <div
              role="alert"
              className="bg-[#fef2f2] border border-[#fecaca] text-[#b91c1c] p-3.5 rounded-2xl mb-4 font-medium text-sm"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {/* Full Name */}
            <div className="mb-3.5">
              <label className="block font-semibold text-[#0d2e4f] mb-1.5 text-sm">
                Full Name
              </label>

              <input
                type="text"
                name="fullname"
                value={formData.fullname}
                onChange={handleChange}
                placeholder="John Doe"
                className="w-full border border-[#cce2f0] bg-[#f5faff] text-[#0d2e4f] rounded-xl px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-[#2fd3a0] outline-none"
              />
            </div>

            {/* Email */}
            <div className="mb-3.5">
              <label className="block font-semibold text-[#0d2e4f] mb-1.5 text-sm">
                Email
              </label>

              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="john@email.com"
                className="w-full border border-[#cce2f0] bg-[#f5faff] text-[#0d2e4f] rounded-xl px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-[#2fd3a0] outline-none"
              />
            </div>

            {/* Password */}
            <div className="mb-3.5">
              <label className="block font-semibold text-[#0d2e4f] mb-1.5 text-sm">
                Password
              </label>

              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Minimum 6 characters"
                className="w-full border border-[#cce2f0] bg-[#f5faff] text-[#0d2e4f] rounded-xl px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-[#2fd3a0] outline-none"
              />
            </div>

            {/* Confirm Password */}
            <div className="mb-5">
              <label className="block font-semibold text-[#0d2e4f] mb-1.5 text-sm">
                Confirm Password
              </label>

              <input
                type="password"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="Re-enter password"
                className="w-full border border-[#cce2f0] bg-[#f5faff] text-[#0d2e4f] rounded-xl px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-[#2fd3a0] outline-none"
              />
            </div>

            {/* CREATE ACCOUNT BUTTON */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#2fd3a0] hover:bg-[#24c090] disabled:opacity-60 transition text-[#0d2e4f] py-3 rounded-xl font-bold text-base cursor-pointer"
            >
              {loading ? "Creating Account..." : "Create Account →"}
            </button>
          </form>

          {/* LOGIN SECTION */}
          <div className="text-center mt-4">
            <p className="text-[#486b8a] mb-2 text-sm">
              Already have an account?
            </p>

            <button
              type="button"
              onClick={() => navigate("/login")}
              className="w-full bg-[#e1eff8] border-2 border-[#16487a] text-[#0d2e4f] hover:bg-[#d6f7ec] transition font-semibold py-2.5 rounded-xl cursor-pointer text-sm"
            >
              Log In
            </button>
          </div>

          {/* Footer */}
          <p className="text-center text-xs text-[#486b8a] mt-4 leading-relaxed">
            By creating an account, you agree to use
            TIGOM responsibly. Your account is saved
            to the TIGOM SQLite database.
          </p>
        </div>
      </div>
    </div>
  );
}