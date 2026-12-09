import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Mail, Lock, KeyRound, ArrowLeft, CheckCircle2 } from "lucide-react";

const API_URL = "http://localhost:3001";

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

  return (
    <div className="min-h-screen bg-[#071912] text-[#f5f2eb] flex items-center justify-center p-6">
      <div className="w-full max-w-md p-6 rounded-2xl bg-[#0d261c] border border-[#244d3c] shadow-xl">
        <button
          type="button"
          onClick={() => navigate("/login")}
          className="inline-flex items-center gap-1.5 text-xs text-[#a3e635] hover:underline mb-5 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Log In</span>
        </button>

        <h1 className="text-2xl font-bold text-[#f5f2eb]">Reset Password</h1>
        <p className="text-xs text-[#b8c7be] mt-1 mb-5">
          Recover access to your TIGOM account using your registered email.
        </p>

        {error && (
          <div className="mb-4 p-3 rounded-xl text-sm bg-red-950/60 border border-red-700 text-red-200">
            {error}
          </div>
        )}

        {message && step !== "done" && (
          <div className="mb-4 p-3 rounded-xl text-sm bg-emerald-950/60 border border-emerald-700 text-emerald-200">
            {message}
            {generatedToken && (
              <p className="mt-1 text-xs font-mono text-[#a3e635]">
                Reset Code: {generatedToken}
              </p>
            )}
          </div>
        )}

        {step === "request" && (
          <form onSubmit={handleRequestCode} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1.5 text-[#dce5df]">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3.5 top-3.5 text-[#8ca396]" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@tigom.app"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#081a13] border border-[#244d3c] focus:outline-none focus:border-[#a3e635]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl bg-[#a3e635] text-[#081a13] font-semibold hover:opacity-95 transition disabled:opacity-50 cursor-pointer"
            >
              {loading ? "Checking Email..." : "Send Reset Code"}
            </button>
          </form>
        )}

        {step === "reset" && (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1.5 text-[#dce5df]">
                Reset Code
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 absolute left-3.5 top-3.5 text-[#8ca396]" />
                <input
                  type="text"
                  required
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                  placeholder="Enter code"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#081a13] border border-[#244d3c] uppercase focus:outline-none focus:border-[#a3e635]"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5 text-[#dce5df]">
                New Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3.5 top-3.5 text-[#8ca396]" />
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#081a13] border border-[#244d3c] focus:outline-none focus:border-[#a3e635]"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5 text-[#dce5df]">
                Confirm New Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3.5 top-3.5 text-[#8ca396]" />
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#081a13] border border-[#244d3c] focus:outline-none focus:border-[#a3e635]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl bg-[#a3e635] text-[#081a13] font-semibold hover:opacity-95 transition disabled:opacity-50 cursor-pointer"
            >
              {loading ? "Updating Password..." : "Update Password"}
            </button>
          </form>
        )}

        {step === "done" && (
          <div className="space-y-4 text-center py-2">
            <CheckCircle2 className="w-10 h-10 text-[#a3e635] mx-auto" />
            <p className="text-sm text-[#dce5df]">{message}</p>
            <button
              type="button"
              onClick={() => navigate("/login")}
              className="w-full py-2.5 px-4 rounded-xl bg-[#a3e635] text-[#081a13] font-semibold hover:opacity-95 transition cursor-pointer"
            >
              Go to Log In
            </button>
          </div>
        )}
      </div>
    </div>
  );
}