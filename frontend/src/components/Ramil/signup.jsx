import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

const API_URL = "http://localhost:3001";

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
            Start tracking your allowance today.
          </h2>

          <p className="mt-8 text-xl text-green-100 leading-relaxed max-w-lg">
            Create an account and begin managing
            your allowance, expenses, debt,
            and savings goals.
          </p>

          {/* Steps */}
          <div className="mt-16 space-y-6">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-white text-[#006241] font-bold flex items-center justify-center">
                1
              </div>

              <span className="font-bold text-xl">
                Create Account
              </span>
            </div>

            <div className="flex items-center gap-4 opacity-70">
              <div className="w-10 h-10 rounded-full border border-white flex items-center justify-center">
                2
              </div>

              <span className="text-xl">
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
            src="https://images.unsplash.com/photo-1554224155-6726b3ff858f"
            alt="Budget Planning"
            className="w-full h-[280px] object-cover rounded-3xl"
          />

          <p className="mt-4 text-green-100">
            Secure on your device. Export or remove
            your data whenever you want.
          </p>
        </div>
      </div>

      {/* RIGHT SECTION */}
      <div className="w-1/2 flex items-center justify-center">
        <div className="w-[550px]">
          <p className="uppercase tracking-[4px] text-green-700 font-semibold text-sm">
            Step 1 of 3
          </p>

          <h1 className="text-5xl font-bold mt-4 mb-3">
            Create Account
          </h1>

          <p className="text-gray-500 text-lg mb-8">
            Join TIGOM and start your financial
            tracking journey today.
          </p>

          {error && (
            <div className="bg-red-100 text-red-700 p-4 rounded-2xl mb-6 font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {/* Full Name */}
            <div className="mb-5">
              <label className="block font-semibold mb-2">
                Full Name
              </label>

              <input
                type="text"
                name="fullname"
                value={formData.fullname}
                onChange={handleChange}
                placeholder="John Doe"
                className="w-full border border-gray-300 rounded-2xl p-4 focus:ring-2 focus:ring-green-700 outline-none"
              />
            </div>

            {/* Email */}
            <div className="mb-5">
              <label className="block font-semibold mb-2">
                Email
              </label>

              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="john@email.com"
                className="w-full border border-gray-300 rounded-2xl p-4 focus:ring-2 focus:ring-green-700 outline-none"
              />
            </div>

            {/* Password */}
            <div className="mb-5">
              <label className="block font-semibold mb-2">
                Password
              </label>

              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Minimum 6 characters"
                className="w-full border border-gray-300 rounded-2xl p-4 focus:ring-2 focus:ring-green-700 outline-none"
              />
            </div>

            {/* Confirm Password */}
            <div className="mb-6">
              <label className="block font-semibold mb-2">
                Confirm Password
              </label>

              <input
                type="password"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="Re-enter password"
                className="w-full border border-gray-300 rounded-2xl p-4 focus:ring-2 focus:ring-green-700 outline-none"
              />
            </div>

            {/* CREATE ACCOUNT BUTTON */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-green-700 hover:bg-green-800 disabled:opacity-60 transition text-white py-4 rounded-2xl font-bold text-xl"
            >
              {loading ? "Creating Account..." : "Create Account →"}
            </button>
          </form>

          {/* LOGIN SECTION */}
          <div className="text-center mt-8">
            <p className="text-gray-600 mb-4">
              Already have an account?
            </p>

            <button
              type="button"
              onClick={() => navigate("/login")}
              className="w-full border-2 border-green-700 text-green-700 hover:bg-green-700 hover:text-white transition font-semibold py-4 rounded-2xl"
            >
              Log In
            </button>
          </div>

          {/* Footer */}
          <p className="text-center text-sm text-gray-400 mt-10 leading-relaxed">
            By creating an account, you agree to use
            TIGOM responsibly. Your account is saved
            to the TIGOM SQLite database.
          </p>
        </div>
      </div>
    </div>
  );
}