import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Download, LogOut, RotateCcw, Save } from "lucide-react";
import { notifyDataChanged } from "../../lib/api";

const API_BASE = "http://localhost:3001";

const DEFAULT_SETTINGS = {
  nickname: "",
  school: "",
  budgetPeriod: "weekly",
  budgetLimit: 1000,
  savingsTarget: 5000,
  monthlyAllowance: 4500,
  monthStartDay: "1st",
  budgetAlerts: true,
  impulseReminders: true,
  reportReminders: true,
};

export function getStoredUser() {
  try {
    const raw =
      localStorage.getItem("tigomUser") || sessionStorage.getItem("tigomUser");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

const settingsKey = () => {
  const user = getStoredUser();
  return `tigom_settings_v1_${user?.id || user?.user_id || "guest"}`;
};

export function loadSettings() {
  try {
    return {
      ...DEFAULT_SETTINGS,
      ...JSON.parse(localStorage.getItem(settingsKey())),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

const post = async (path, body, method = "POST") => {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, data };
};

const inputClass =
  "mt-1.5 border border-gray-200 bg-white px-3.5 py-2.5 rounded-xl w-full text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:ring-2 focus:ring-[#006241]/25 focus:border-[#006241] transition";

const primaryButtonClass =
  "inline-flex items-center justify-center gap-2 bg-[#006241] hover:bg-[#004f34] text-white font-semibold text-sm px-5 py-2.5 rounded-xl disabled:opacity-60 cursor-pointer transition";

function SectionCard({ title, subtitle, children, footer }) {
  return (
    <section className="bg-white rounded-2xl border border-gray-200/80 p-6 sm:p-7 shadow-2xs flex flex-col justify-between">
      <div>
        <h2 className="text-xl font-bold text-gray-900">{title}</h2>
        {subtitle && <p className="text-sm text-gray-500 mt-1">{subtitle}</p>}
        <div className="mt-5 space-y-4">{children}</div>
      </div>
      {footer && <div className="mt-6 pt-4 border-t border-gray-100">{footer}</div>}
    </section>
  );
}

function Field({ label, hint, ...props }) {
  return (
    <label className="block text-sm font-semibold text-gray-800">
      {label}
      <input {...props} className={`${inputClass} font-normal`} />
      {hint && <span className="block text-xs font-normal text-gray-400 mt-1">{hint}</span>}
    </label>
  );
}

function PillToggle({ checked, onChange, title, description }) {
  return (
    <label className="flex items-start justify-between gap-4 py-2 cursor-pointer">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-gray-900">{title}</p>
        {description && (
          <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">{description}</p>
        )}
      </div>
      <span className="relative inline-flex items-center shrink-0 mt-0.5">
        <input
          type="checkbox"
          checked={Boolean(checked)}
          onChange={(e) => onChange(e.target.checked)}
          className="sr-only peer"
        />
        <span className="w-11 h-6 bg-gray-200 peer-focus:ring-2 peer-focus:ring-[#006241]/30 rounded-full peer peer-checked:bg-[#006241] transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-transform peer-checked:after:translate-x-5" />
      </span>
    </label>
  );
}

export default function Settings() {
  const navigate = useNavigate();
  const user = getStoredUser();
  const userId = user?.id || user?.user_id;

  const [account, setAccount] = useState({
    name: user?.full_name || user?.fullname || "",
    email: user?.email || "",
  });
  const [prefs, setPrefs] = useState(() => {
    const saved = loadSettings();
    return { ...saved, school: saved.school || user?.school || "" };
  });
  const [password, setPassword] = useState({
    current: "",
    next: "",
    confirm: "",
  });
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState({ error: false, text: "" });

  useEffect(() => {
    if (!userId) return;

    fetch(`${API_BASE}/api/settings/${userId}`)
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((saved) => {
        const merged = {
          ...DEFAULT_SETTINGS,
          ...saved,
          school: saved.school || user?.school || "",
        };
        localStorage.setItem(settingsKey(), JSON.stringify(merged));
        setPrefs(merged);
      })
      .catch(() =>
        setStatus({
          error: true,
          text: "Could not load your settings. Is the backend running?",
        })
      );
    // Load once per user
  }, [userId]);

  const succeed = (text) => setStatus({ error: false, text });
  const fail = (text) => setStatus({ error: true, text });

  const setPref = (key, value) =>
    setPrefs((prev) => ({ ...prev, [key]: value }));

  const persistPrefs = async (keys, message) => {
    if (!userId) return fail("Please log in first.");
    const changes = Object.fromEntries(keys.map((key) => [key, prefs[key]]));
    const nextLocal = { ...prefs, ...changes };

    try {
      const { ok, data } = await post(
        `/api/settings/${userId}`,
        changes,
        "PUT"
      );
      if (!ok) return fail(data.message || "Could not save.");
      const merged = { ...nextLocal, ...data };
      localStorage.setItem(settingsKey(), JSON.stringify(merged));
      setPrefs(merged);
    } catch {
      return fail("Cannot reach the server. Make sure the backend is running.");
    }

    if (keys.includes("school") && user) {
      localStorage.setItem(
        "tigomUser",
        JSON.stringify({ ...getStoredUser(), school: prefs.school })
      );
    }
    notifyDataChanged();
    succeed(message);
  };

  const saveAccount = async (e) => {
    e.preventDefault();
    if (!userId) return fail("Please log in first.");
    setBusy(true);
    try {
      const { ok } = await post(
        `/api/profile/${userId}`,
        {
          full_name: account.name,
          email: account.email,
          currency: user?.currency || "PHP",
        },
        "PUT"
      );
      if (!ok) {
        fail("Could not save. The email may already be in use.");
        return;
      }
      localStorage.setItem(
        "tigomUser",
        JSON.stringify({
          ...getStoredUser(),
          full_name: account.name.trim(),
          fullname: account.name.trim(),
          email: account.email.trim().toLowerCase(),
        })
      );
      succeed("Account saved.");
    } catch {
      fail("Cannot reach the server. Make sure the backend is running.");
    } finally {
      setBusy(false);
    }
  };

  const handleSaveAll = async (e) => {
    e.preventDefault();
    if (!userId) return fail("Please log in first.");
    setBusy(true);
    try {
      await post(
        `/api/profile/${userId}`,
        {
          full_name: account.name,
          email: account.email,
          currency: user?.currency || "PHP",
        },
        "PUT"
      ).catch(() => ({ ok: false }));

      const { ok, data } = await post(`/api/settings/${userId}`, prefs, "PUT");
      if (!ok) return fail(data.message || "Could not save all changes.");

      const merged = { ...prefs, ...data };
      localStorage.setItem(settingsKey(), JSON.stringify(merged));
      setPrefs(merged);
      if (user) {
        localStorage.setItem(
          "tigomUser",
          JSON.stringify({
            ...getStoredUser(),
            full_name: account.name.trim(),
            fullname: account.name.trim(),
            school: prefs.school,
          })
        );
      }
      notifyDataChanged();
      succeed("All settings saved.");
    } catch {
      fail("Cannot reach the server. Make sure the backend is running.");
    } finally {
      setBusy(false);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (!userId) return fail("Please log in first.");
    if (password.next.length < 6)
      return fail("New password must be at least 6 characters.");
    if (password.next !== password.confirm)
      return fail("New passwords do not match.");

    setBusy(true);
    try {
      const { ok, data } = await post(
        `/api/settings/${userId}/password`,
        { currentPassword: password.current, newPassword: password.next },
        "PUT"
      );
      if (!ok) return fail(data.message || "Could not change the password.");

      setPassword({ current: "", next: "", confirm: "" });
      succeed("Password changed.");
    } catch {
      fail("Cannot reach the server. Make sure the backend is running.");
    } finally {
      setBusy(false);
    }
  };

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      user: { id: userId, name: account.name, email: account.email },
      settings: prefs,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "tigom-settings.json";
    link.click();
    URL.revokeObjectURL(url);
    succeed("Exported settings as JSON.");
  };

  const handleResetLocal = () => {
    if (!window.confirm("Reset local preferences back to default values?")) return;
    localStorage.setItem(settingsKey(), JSON.stringify(DEFAULT_SETTINGS));
    setPrefs(DEFAULT_SETTINGS);
    notifyDataChanged();
    succeed("Preferences reset to default.");
  };

  const handleLogout = () => {
    ["isLoggedIn", "tigomUser", "tigomToken", "tigom_token", "profile"].forEach(
      (key) => localStorage.removeItem(key)
    );
    sessionStorage.removeItem("tigomUser");
    sessionStorage.removeItem("tigomToken");
    navigate("/login");
  };

  const approxDaily = Math.max(0, Math.round(Number(prefs.monthlyAllowance || 0) / 31));

  return (
    <main className="min-h-screen bg-[#F7F8F5] text-gray-900 px-6 sm:px-10 py-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-7">
          <div>
            <p className="uppercase tracking-[0.2em] text-xs font-semibold text-[#006241]">
              PREFERENCES
            </p>
            <h1 className="text-4xl font-bold text-gray-900 mt-1">Settings</h1>
            <p className="text-sm text-gray-500 mt-1">
              Adjust your account, budget limits, notifications, and data preferences.
            </p>
          </div>

          <button
            type="button"
            onClick={handleSaveAll}
            disabled={busy || !userId}
            className={primaryButtonClass}
          >
            <Save size={16} />
            Save changes
          </button>
        </div>

        {status.text && (
          <div
            role="status"
            className={`sticky top-4 z-10 mb-6 rounded-2xl border px-4 py-3 text-sm ${
              status.error
                ? "bg-red-50 border-red-200 text-red-700"
                : "bg-[#EBF7F0] border-[#006241]/30 text-[#006241]"
            }`}
          >
            {status.text}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          {/* Personal & Account Information */}
          <SectionCard
            title="Personal information"
            subtitle="Used on your dashboard greeting and profile."
            footer={
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => navigate("/profile")}
                  className="text-sm font-semibold text-[#006241] hover:underline cursor-pointer"
                >
                  View profile page →
                </button>
                <button
                  type="button"
                  onClick={saveAccount}
                  disabled={busy || !userId}
                  className={primaryButtonClass}
                >
                  Save account
                </button>
              </div>
            }
          >
            {!userId && (
              <p className="text-sm text-gray-500">Log in to edit your account.</p>
            )}
            <Field
              label="Full name"
              required
              placeholder="Your full name"
              value={account.name}
              onChange={(e) => setAccount({ ...account, name: e.target.value })}
            />
            <Field
              label="Nickname"
              placeholder="e.g., Ram"
              value={prefs.nickname}
              onChange={(e) => setPref("nickname", e.target.value)}
            />
            <Field
              label="School or campus"
              placeholder="e.g., Main Campus"
              value={prefs.school}
              onChange={(e) => setPref("school", e.target.value)}
            />
            <Field
              label="Email"
              type="email"
              required
              value={account.email}
              onChange={(e) => setAccount({ ...account, email: e.target.value })}
            />
          </SectionCard>

          {/* Money & Budget */}
          <SectionCard
            title="Money and budget"
            subtitle="Drives your allowance pacing, budget period, and savings goals."
            footer={
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() =>
                    persistPrefs(
                      [
                        "budgetPeriod",
                        "budgetLimit",
                        "savingsTarget",
                        "monthlyAllowance",
                        "monthStartDay",
                      ],
                      "Budget preferences saved."
                    )
                  }
                  disabled={busy || !userId}
                  className={primaryButtonClass}
                >
                  Save budget
                </button>
              </div>
            }
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field
                label="Monthly allowance (₱)"
                type="number"
                min="0"
                required
                value={prefs.monthlyAllowance}
                onChange={(e) => setPref("monthlyAllowance", e.target.value)}
              />
              <Field
                label="Budget limit (₱)"
                type="number"
                min="0"
                required
                value={prefs.budgetLimit}
                onChange={(e) => setPref("budgetLimit", e.target.value)}
              />
            </div>

            <p className="text-xs text-gray-500">
              ≈ ₱{approxDaily.toLocaleString("en-PH")} per day
            </p>

            <div className="flex flex-wrap gap-2">
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-[#EBF7F0] text-[#006241]">
                Daily: ₱{approxDaily.toLocaleString("en-PH")}
              </span>
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-700">
                Budget: ₱{Number(prefs.budgetLimit || 0).toLocaleString("en-PH")}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block text-sm font-semibold text-gray-800">
                Budget period
                <select
                  value={prefs.budgetPeriod}
                  onChange={(e) => setPref("budgetPeriod", e.target.value)}
                  className={`${inputClass} font-normal`}
                >
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                </select>
              </label>

              <label className="block text-sm font-semibold text-gray-800">
                Month start
                <select
                  value={prefs.monthStartDay}
                  onChange={(e) => setPref("monthStartDay", e.target.value)}
                  className={`${inputClass} font-normal`}
                >
                  <option value="1st">1st of the month</option>
                  <option value="15th">15th of the month</option>
                </select>
              </label>
            </div>

            <Field
              label="Savings target (₱)"
              type="number"
              min="0"
              required
              value={prefs.savingsTarget}
              onChange={(e) => setPref("savingsTarget", e.target.value)}
            />
          </SectionCard>

          {/* Notifications */}
          <SectionCard
            title="Notifications"
            subtitle="Reminders and alerts you want surfaced across your app."
            footer={
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() =>
                    persistPrefs(
                      ["budgetAlerts", "impulseReminders", "reportReminders"],
                      "Notification preferences saved."
                    )
                  }
                  disabled={busy || !userId}
                  className={primaryButtonClass}
                >
                  Save notifications
                </button>
              </div>
            }
          >
            <div className="divide-y divide-gray-100">
              <PillToggle
                checked={prefs.budgetAlerts}
                onChange={(val) => setPref("budgetAlerts", val)}
                title="Budget alerts"
                description="Notify when spending nears or crosses your configured budget limit."
              />
              <PillToggle
                checked={prefs.impulseReminders}
                onChange={(val) => setPref("impulseReminders", val)}
                title="Impulse purchase reminders"
                description="Flag repeated non-essential or impulse spending during the week."
              />
              <PillToggle
                checked={prefs.reportReminders}
                onChange={(val) => setPref("reportReminders", val)}
                title="Weekly report reminders"
                description="Show your weekly summary and pacing check-in."
              />
            </div>
          </SectionCard>

          {/* Data & Security */}
          <SectionCard
            title="Data and security"
            subtitle="Manage your password, local preferences, and session."
          >
            <form onSubmit={changePassword} className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                Change password
              </p>
              <Field
                label="Current password"
                type="password"
                required
                autoComplete="current-password"
                value={password.current}
                onChange={(e) => setPassword({ ...password, current: e.target.value })}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field
                  label="New password"
                  type="password"
                  required
                  autoComplete="new-password"
                  value={password.next}
                  onChange={(e) => setPassword({ ...password, next: e.target.value })}
                />
                <Field
                  label="Confirm password"
                  type="password"
                  required
                  autoComplete="new-password"
                  value={password.confirm}
                  onChange={(e) => setPassword({ ...password, confirm: e.target.value })}
                />
              </div>
              <button
                type="submit"
                disabled={busy || !userId}
                className={primaryButtonClass}
              >
                Update password
              </button>
            </form>

            <div className="pt-4 border-t border-gray-100 space-y-2.5">
              <button
                type="button"
                onClick={handleExportJson}
                className="w-full flex items-center justify-center gap-2 border border-gray-200 hover:bg-gray-50 text-gray-800 font-semibold text-sm py-2.5 px-4 rounded-xl cursor-pointer transition"
              >
                <Download size={16} />
                Export settings (JSON)
              </button>

              <button
                type="button"
                onClick={handleResetLocal}
                className="w-full flex items-center justify-center gap-2 border border-gray-200 hover:bg-gray-50 text-gray-700 font-semibold text-sm py-2.5 px-4 rounded-xl cursor-pointer transition"
              >
                <RotateCcw size={16} />
                Reset preferences
              </button>

              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 bg-red-50/70 hover:bg-red-50 border border-red-200/80 text-red-600 font-semibold text-sm py-2.5 px-4 rounded-xl cursor-pointer transition"
              >
                <LogOut size={16} />
                Log out
              </button>
            </div>
          </SectionCard>
        </div>
      </div>
    </main>
  );
}