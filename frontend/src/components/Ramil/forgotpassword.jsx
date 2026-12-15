import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Mail, Lock, KeyRound, ArrowLeft, CheckCircle2, Wallet } from "lucide-react";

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

export default function ForgotPassword() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [generatedToken, setGeneratedToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [step, setStep] = useState("request"); // "request" | "reset" | "done"
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRequestCode = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || data.error || "Could not process request.");
      }

      setGeneratedToken(data.resetToken || "");
      setResetToken(data.resetToken || "");
      setMessage(data.message || "Reset code generated.");
      setStep("reset");
    } catch (err) {
      setError(err.message || "Unable to reach the backend server.");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (newPassword.length < 6) {
      setError("New password must be at least 6 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          resetToken: resetToken.trim().toUpperCase(),
          newPassword,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || data.error || "Could not reset password.");
      }

      setMessage(data.message || "Password updated successfully.");
      setStep("done");
    } catch (err) {
      setError(err.message || "Unable to reach the backend server.");
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = {
    backgroundColor: "#f5faff",
    borderColor: "#cce2f0",
    color: "#0d2e4f",
  };

  const stepOneDone = step === "reset" || step === "done";
  const stepTwoDone = step === "done";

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
            Get back to tracking your allowance.
          </h2>

          <p
            style={{ color: "#eaf4fa" }}
            className="mt-6 lg:mt-8 text-lg lg:text-xl leading-relaxed max-w-lg opacity-90"
          >
            Forgot your password? Verify your registered email, enter your reset
            code, and set a fresh password without losing your wallets or goals.
          </p>

          {/* Steps */}
          <div className="mt-10 lg:mt-16 space-y-5">
            <div className="flex items-center gap-4">
              <div
                style={
                  stepOneDone
                    ? { backgroundColor: "#2fd3a0", color: "#0d2e4f" }
                    : { backgroundColor: "#f5faff", color: "#0d2e4f" }
                }
                className="w-10 h-10 rounded-full flex items-center justify-center font-bold shrink-0"
              >
                {stepOneDone ? "✓" : "1"}
              </div>

              <span style={{ color: "#f5faff" }} className="font-bold text-lg lg:text-xl">
                Request Reset Code
              </span>
            </div>

            <div
              className={`flex items-center gap-4 ${
                step === "request" ? "opacity-75" : ""
              }`}
            >
              <div
                style={
                  stepTwoDone
                    ? { backgroundColor: "#2fd3a0", color: "#0d2e4f" }
                    : step === "reset"
                      ? { backgroundColor: "#f5faff", color: "#0d2e4f" }
                      : { borderColor: "#f5faff", color: "#f5faff" }
                }
                className={`w-10 h-10 rounded-full flex items-center justify-center font-bold shrink-0 ${
                  step === "request" ? "border" : ""
                }`}
              >
                {stepTwoDone ? "✓" : "2"}
              </div>

              <span
                style={{ color: step === "reset" ? "#f5faff" : "#eaf4fa" }}
                className={`text-lg lg:text-xl ${
                  step === "reset" ? "font-bold" : "font-semibold"
                }`}
              >
                Set New Password
              </span>
            </div>

            <div
              className={`flex items-center gap-4 ${
                stepTwoDone ? "" : "opacity-75"
              }`}
            >
              <div
                style={
                  stepTwoDone
                    ? { backgroundColor: "#f5faff", color: "#0d2e4f" }
                    : { borderColor: "#f5faff", color: "#f5faff" }
                }
                className={`w-10 h-10 rounded-full flex items-center justify-center font-bold shrink-0 ${
                  stepTwoDone ? "" : "border"
                }`}
              >
                3
              </div>

              <span
                style={{ color: stepTwoDone ? "#f5faff" : "#eaf4fa" }}
                className={`text-lg lg:text-xl ${
                  stepTwoDone ? "font-bold" : ""
                }`}
              >
                Log Back In
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Image */}
        <div className="relative z-10 mt-10 lg:mt-0">
          <img
            src="https://images.unsplash.com/photo-1554224155-8d04cb21cd6c"
            alt="Budget recovery"
            className="w-full h-[240px] lg:h-[280px] object-cover rounded-3xl"
          />

          <p style={{ color: "#eaf4fa" }} className="mt-4 opacity-90">
            Safe on your device. Export or remove your data anytime.
          </p>
        </div>
      </div>

      {/* RIGHT SECTION */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-10">
        <div
          style={{
            backgroundColor: "#f5faff",
            borderColor: "#cce2f0",
            color: "#16487a",
          }}
          className="w-full max-w-[550px] border rounded-3xl p-7 sm:p-10 shadow-xs"
        >
          <div className="mb-5">
            <TigomBrand />
          </div>

          <button
            type="button"
            onClick={() => navigate("/login")}
            style={{ color: "#16487a" }}
            className="inline-flex items-center gap-1.5 text-sm font-semibold hover:underline mb-5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Log In</span>
          </button>

          <p
            style={{ color: "#16487a" }}
            className="uppercase tracking-[4px] font-bold text-xs sm:text-sm"
          >
            Account Recovery
          </p>

          <h1
            style={{ color: "#0d2e4f" }}
            className="text-4xl sm:text-5xl font-bold mt-3 mb-2"
          >
            Reset Password
          </h1>

          <p style={{ color: "#486b8a" }} className="text-base sm:text-lg mb-7">
            Recover access to your TIGOM account using your registered email.
          </p>

          {error && (
            <div
              role="alert"
              style={{
                backgroundColor: "#fef2f2",
                borderColor: "#fecaca",
                color: "#b91c1c",
              }}
              className="mb-5 p-4 rounded-2xl border text-sm font-medium"
            >
              {error}
            </div>
          )}

          {message && step !== "done" && (
            <div
              style={{
                backgroundColor: "#d6f7ec",
                borderColor: "#9cebd2",
                color: "#0d2e4f",
              }}
              className="mb-5 p-4 rounded-2xl border text-sm font-medium"
            >
              {message}
              {generatedToken && (
                <p
                  style={{ color: "#0d2e4f" }}
                  className="mt-1.5 text-xs font-mono font-bold"
                >
                  Reset Code: {generatedToken}
                </p>
              )}
            </div>
          )}

          {step === "request" && (
            <form onSubmit={handleRequestCode} className="space-y-5">
              <div>
                <label
                  style={{ color: "#0d2e4f" }}
                  className="block text-sm font-semibold mb-2"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail
                    style={{ color: "#486b8a" }}
                    className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2"
                  />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@tigom.app"
                    style={inputStyle}
                    className="w-full pl-11 pr-4 py-3.5 rounded-2xl border text-sm outline-none focus:ring-2 focus:ring-[#2fd3a0]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                style={{ backgroundColor: "#2fd3a0", color: "#0d2e4f" }}
                className="w-full py-4 px-5 rounded-2xl font-bold text-lg transition disabled:opacity-60 cursor-pointer"
              >
                {loading ? "Checking Email..." : "Send Reset Code"}
              </button>
            </form>
          )}

          {step === "reset" && (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div>
                <label
                  style={{ color: "#0d2e4f" }}
                  className="block text-sm font-semibold mb-2"
                >
                  Reset Code
                </label>
                <div className="relative">
                  <KeyRound
                    style={{ color: "#486b8a" }}
                    className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2"
                  />
                  <input
                    type="text"
                    required
                    value={resetToken}
                    onChange={(e) => setResetToken(e.target.value)}
                    placeholder="Enter code"
                    style={inputStyle}
                    className="w-full pl-11 pr-4 py-3.5 rounded-2xl border uppercase text-sm outline-none focus:ring-2 focus:ring-[#2fd3a0]"
                  />
                </div>
              </div>

              <div>
                <label
                  style={{ color: "#0d2e4f" }}
                  className="block text-sm font-semibold mb-2"
                >
                  New Password
                </label>
                <div className="relative">
                  <Lock
                    style={{ color: "#486b8a" }}
                    className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2"
                  />
                  <input
                    type="password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    style={inputStyle}
                    className="w-full pl-11 pr-4 py-3.5 rounded-2xl border text-sm outline-none focus:ring-2 focus:ring-[#2fd3a0]"
                  />
                </div>
              </div>

              <div>
                <label
                  style={{ color: "#0d2e4f" }}
                  className="block text-sm font-semibold mb-2"
                >
                  Confirm New Password
                </label>
                <div className="relative">
                  <Lock
                    style={{ color: "#486b8a" }}
                    className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2"
                  />
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    style={inputStyle}
                    className="w-full pl-11 pr-4 py-3.5 rounded-2xl border text-sm outline-none focus:ring-2 focus:ring-[#2fd3a0]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                style={{ backgroundColor: "#2fd3a0", color: "#0d2e4f" }}
                className="w-full py-4 px-5 rounded-2xl font-bold text-lg transition disabled:opacity-60 cursor-pointer"
              >
                {loading ? "Updating Password..." : "Update Password"}
              </button>
            </form>
          )}

          {step === "done" && (
            <div className="space-y-5 text-center py-3">
              <div
                style={{ backgroundColor: "#d6f7ec", color: "#0d2e4f" }}
                className="w-14 h-14 rounded-full flex items-center justify-center mx-auto"
              >
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <p style={{ color: "#0d2e4f" }} className="text-base font-medium">
                {message}
              </p>
              <button
                type="button"
                onClick={() => navigate("/login")}
                style={{ backgroundColor: "#2fd3a0", color: "#0d2e4f" }}
                className="w-full py-4 px-5 rounded-2xl font-bold text-lg transition cursor-pointer"
              >
                Go to Log In
              </button>
            </div>
          )}

          <p
            style={{ color: "#486b8a" }}
            className="text-center text-xs sm:text-sm mt-8 leading-relaxed"
          >
            Connected to TIGOM backend API. Your account and financial data are
            stored in SQLite.
          </p>
        </div>
      </div>
    </div>
  );
}