import React, { useState } from "react";
import { KeyRound, Mail, ShieldCheck, ArrowRight, CheckCircle2 } from "lucide-react";

export default function PasswordResetFlow({ onBackToLogin }) {
  const [step, setStep] = useState(1); // 1 = Request Code, 2 = Enter Code & New Password, 3 = Done
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [status, setStatus] = useState({ type: "", text: "" });
  const [loading, setLoading] = useState(false);

  // Step 1: Request reset code (sends notification to Admin)
  const handleRequestCode = async (e) => {
    e.preventDefault();
    setLoading(true);
    setStatus({ type: "", text: "" });

    try {
      const res = await fetch("http://localhost:3001/api/auth/request-password-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.message || "Failed to request reset.");

      setStatus({ type: "success", text: data.message });
      setStep(2);
    } catch (err) {
      setStatus({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Verify code from Admin & update password
  const handleResetPassword = async (e) => {
    e.preventDefault();
    setLoading(true);
    setStatus({ type: "", text: "" });

    try {
      const res = await fetch("http://localhost:3001/api/auth/confirm-password-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code, newPassword }),
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.message || "Invalid reset code.");

      setStatus({ type: "success", text: data.message });
      setStep(3);
    } catch (err) {
      setStatus({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto p-6 rounded-2xl bg-[#0d261c] border border-[#244d3c] text-[#f5f2eb] shadow-xl">
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2.5 rounded-xl bg-[#163d2d] text-[#a3e635]">
          <KeyRound className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-xl font-semibold">Reset Password</h2>
          <p className="text-xs text-[#b8c7be]">
            {step === 1 && "Step 1: Send a reset code notification to the Admin"}
            {step === 2 && "Step 2: Enter the 6-digit code from the Admin"}
            {step === 3 && "Completed"}
          </p>
        </div>
      </div>

      {status.text && (
        <div
          className={`mb-4 p-3 rounded-xl text-sm ${
            status.type === "error"
              ? "bg-red-950/60 border border-red-700 text-red-200"
              : "bg-emerald-950/60 border border-emerald-700 text-emerald-200"
          }`}
        >
          {status.text}
        </div>
      )}

      {step === 1 && (
        <form onSubmit={handleRequestCode} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1.5 text-[#dce5df]">Account Email</label>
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
            className="w-full py-2.5 px-4 rounded-xl bg-[#a3e635] text-[#081a13] font-semibold flex items-center justify-center gap-2 hover:opacity-95 transition disabled:opacity-50"
          >
            {loading ? "Sending to Admin..." : "Send Code to Admin"}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      )}

      {step === 2 && (
        <form onSubmit={handleResetPassword} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1.5 text-[#dce5df]">
              6-Digit Code (from Admin Notification)
            </label>
            <div className="relative">
              <ShieldCheck className="w-4 h-4 absolute left-3.5 top-3.5 text-[#8ca396]" />
              <input
                type="text"
                maxLength={6}
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="123456"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#081a13] border border-[#244d3c] tracking-widest font-mono text-lg focus:outline-none focus:border-[#a3e635]"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5 text-[#dce5df]">New Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Enter new password"
              className="w-full px-4 py-2.5 rounded-xl bg-[#081a13] border border-[#244d3c] focus:outline-none focus:border-[#a3e635]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-xl bg-[#a3e635] text-[#081a13] font-semibold hover:opacity-95 transition disabled:opacity-50"
          >
            {loading ? "Resetting..." : "Confirm New Password"}
          </button>
        </form>
      )}

      {step === 3 && (
        <div className="text-center py-4 space-y-4">
          <CheckCircle2 className="w-12 h-12 text-[#a3e635] mx-auto" />
          <p className="text-sm text-[#dce5df]">Your password has been updated.</p>
          {onBackToLogin && (
            <button
              onClick={onBackToLogin}
              className="w-full py-2.5 px-4 rounded-xl bg-[#163d2d] text-[#f5f2eb] font-medium hover:bg-[#1e523d] transition"
            >
              Return to Log In
            </button>
          )}
        </div>
      )}
    </div>
  );
}