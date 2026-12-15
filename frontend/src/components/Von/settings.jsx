import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import { notifyDataChanged } from "../../lib/api";

const API_BASE = "http://localhost:3001";

const DEFAULT_SETTINGS = {
  nickname: "",
  school: "",
  budgetPeriod: "weekly",
  budgetLimit: 1000,
  savingsTarget: 5000,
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

const inputClass = "mt-1 border border-gray-200 p-2 rounded-lg w-full text-gray-900";
const buttonClass =
  "bg-green-700 text-white px-5 py-2 rounded-xl hover:bg-green-800 disabled:opacity-60 cursor-pointer";

function Card({ title, onSubmit, action, disabled, children }) {
  return (
    <form
      onSubmit={onSubmit}
      className="bg-white rounded-3xl border border-gray-200 p-6 sm:p-8 space-y-4"
    >
      <h2 className="text-2xl font-bold text-gray-900">{title}</h2>
      {children}
      <button type="submit" disabled={disabled} className={buttonClass}>
        {action}
      </button>
    </form>
  );
}

function Field({ label, ...props }) {
  return (
    <label className="block text-sm text-gray-500">
      {label}
      <input {...props} className={inputClass} />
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
        localStorage.setItem(settingsKey(), JSON.stringify(saved));
        setPrefs({ ...saved, school: saved.school || user?.school || "" });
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

  const savePrefs = (keys, message) => async (e) => {
    e.preventDefault();
    const changes = Object.fromEntries(keys.map((key) => [key, prefs[key]]));

    try {
      const { ok, data } = await post(
        `/api/settings/${userId}`,
        changes,
        "PUT"
      );
      if (!ok) return fail(data.message || "Could not save.");
      localStorage.setItem(settingsKey(), JSON.stringify(data));
      setPrefs((prev) => ({ ...prev, ...data }));
    } catch {
      return fail("Cannot reach the server. Make sure the backend is running.");
    }

    // The Profile page reads school from the stored user
    if (keys.includes("school") && user) {
      localStorage.setItem(
        "tigomUser",
        JSON.stringify({ ...getStoredUser(), school: prefs.school })
      );
    }
    // Dashboard, Add Expense and Budget pages reload with the new values
    notifyDataChanged();
    succeed(message);
  };

  const saveAccount = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { ok } = await post(
        `/api/profile/${userId}`,
        {
          full_name: account.name,
          email: account.email,
          currency: user.currency || "PHP",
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

  const changePassword = async (e) => {
    e.preventDefault();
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

  const handleLogout = () => {
    ["isLoggedIn", "tigomUser", "tigomToken", "tigom_token", "profile"].forEach(
      (key) => localStorage.removeItem(key)
    );
    sessionStorage.removeItem("tigomUser");
    sessionStorage.removeItem("tigomToken");
    navigate("/login");
  };

  const passwordField = (key, label, autoComplete) => (
    <Field
      label={label}
      type="password"
      required
      autoComplete={autoComplete}
      value={password[key]}
      onChange={(e) => setPassword({ ...password, [key]: e.target.value })}
    />
  );

  const toggle = (key, label) => (
    <label className="flex justify-between items-center gap-4 bg-gray-100 rounded-2xl p-4 text-gray-800">
      {label}
      <input
        type="checkbox"
        checked={prefs[key]}
        onChange={(e) => setPref(key, e.target.checked)}
        className="w-5 h-5 accent-green-700"
      />
    </label>
  );

  return (
    <main className="p-6 sm:p-10">
      <div className="mb-8">
        <p className="uppercase tracking-[4px] text-green-700 font-semibold text-sm">
          My Account
        </p>
        <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 mt-1">
          Settings
        </h1>
        <p className="text-gray-500 mt-2">
          Manage your account, preferences, and security.
        </p>
      </div>

      {status.text && (
        <div
          role="status"
          className={`sticky top-4 z-10 mb-6 rounded-2xl border px-4 py-3 text-sm ${
            status.error
              ? "bg-red-50 border-red-200 text-red-700"
              : "bg-green-50 border-green-200 text-green-800"
          }`}
        >
          {status.text}
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-6 items-start">
        <Card
          title="Account settings"
          action="Save Account"
          onSubmit={saveAccount}
          disabled={busy || !userId}
        >
          {!userId && (
            <p className="text-sm text-gray-500">Log in to edit your account.</p>
          )}
          <Field
            label="Full name"
            required
            value={account.name}
            onChange={(e) => setAccount({ ...account, name: e.target.value })}
          />
          <Field
            label="Email address"
            type="email"
            required
            value={account.email}
            onChange={(e) => setAccount({ ...account, email: e.target.value })}
          />
        </Card>

        <Card
          title="Profile preferences"
          action="Save Profile"
          disabled={!userId}
          onSubmit={savePrefs(["nickname", "school"], "Profile preferences saved.")}
        >
          <Field
            label="Nickname"
            value={prefs.nickname}
            onChange={(e) => setPref("nickname", e.target.value)}
          />
          <Field
            label="School / University"
            value={prefs.school}
            onChange={(e) => setPref("school", e.target.value)}
          />
        </Card>

        <Card
          title="Budget preferences"
          action="Save Budget"
          disabled={!userId}
          onSubmit={savePrefs(
            ["budgetPeriod", "budgetLimit", "savingsTarget"],
            "Budget preferences saved."
          )}
        >
          <label className="block text-sm text-gray-500">
            Budget period
            <select
              value={prefs.budgetPeriod}
              onChange={(e) => setPref("budgetPeriod", e.target.value)}
              className={inputClass}
            >
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </label>
          <p className="text-sm text-gray-500">
            These appear on your Dashboard, Add Expense and Budget pages.
          </p>
          <Field
            label="Budget limit (₱)"
            type="number"
            min="0"
            required
            value={prefs.budgetLimit}
            onChange={(e) => setPref("budgetLimit", e.target.value)}
          />
          <Field
            label="Savings target (₱)"
            type="number"
            min="0"
            required
            value={prefs.savingsTarget}
            onChange={(e) => setPref("savingsTarget", e.target.value)}
          />
        </Card>

        <Card
          title="Notification preferences"
          action="Save Notifications"
          disabled={!userId}
          onSubmit={savePrefs(
            ["budgetAlerts", "impulseReminders", "reportReminders"],
            "Notification preferences saved."
          )}
        >
          {toggle("budgetAlerts", "Budget alerts")}
          {toggle("impulseReminders", "Impulse purchase reminders")}
          {toggle("reportReminders", "Weekly report reminders")}
        </Card>

        <Card
          title="Security settings"
          action="Change Password"
          onSubmit={changePassword}
          disabled={busy || !userId}
        >
          {!userId && (
            <p className="text-sm text-gray-500">
              Log in to change your password.
            </p>
          )}
          {passwordField("current", "Current password", "current-password")}
          {passwordField("next", "New password", "new-password")}
          {passwordField("confirm", "Confirm new password", "new-password")}
        </Card>

        <div className="bg-white rounded-3xl border border-gray-200 p-6 sm:p-8">
          <h2 className="text-2xl font-bold text-gray-900">Log out</h2>
          <p className="text-gray-500 mt-1 mb-6">
            Sign out of TIGOM on this device.
          </p>
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-2 border border-gray-200 px-5 py-2 rounded-xl text-gray-700 hover:bg-red-50 hover:text-red-600 cursor-pointer"
          >
            <LogOut size={20} />
            Log Out
          </button>
        </div>
      </div>
    </main>
  );
}
