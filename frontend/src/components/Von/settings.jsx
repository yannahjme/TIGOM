import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { LogOut, Save } from "lucide-react";
import { notifyDataChanged } from "../../lib/api";

const API_BASE = "http://localhost:3001";
const NETWORK_ERROR = "Cannot reach the server. Make sure the backend is running.";

const DEFAULT_SETTINGS = {
  nickname: "",
  school: "",
  budgetPeriod: "weekly",
  budgetLimit: "",
  savingsTarget: "",
  monthlyAllowance: "",
  monthStartDay: "1st",
  budgetAlerts: true,
  impulseReminders: true,
  reportReminders: true,
};
const ALL_KEYS = Object.keys(DEFAULT_SETTINGS);
const BUDGET_KEYS = ["budgetPeriod", "budgetLimit", "savingsTarget", "monthlyAllowance", "monthStartDay"];

const TOGGLES = [
  ["budgetAlerts", "Budget alerts", "Notify when spending nears or crosses your configured budget limit."],
  ["impulseReminders", "Impulse purchase reminders", "Flag repeated non-essential or impulse spending during the week."],
  ["reportReminders", "Weekly report reminders", "Show your weekly summary and pacing check-in."],
];
const TOGGLE_KEYS = TOGGLES.map(([key]) => key);

const PASSWORD_FIELDS = [
  ["current", "Current password", "current-password"],
  ["next", "New password", "new-password"],
  ["confirm", "Confirm password", "new-password"],
];

export function getStoredUser() {
  try {
    const raw = localStorage.getItem("tigomUser") || sessionStorage.getItem("tigomUser");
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
    return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem(settingsKey())) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

const saveLocal = (key, value) => localStorage.setItem(key, JSON.stringify(value));
const syncUser = (patch) => saveLocal("tigomUser", { ...getStoredUser(), ...patch });

const put = async (path, body) => {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return { ok: res.ok, data: await res.json().catch(() => ({})) };
};

const labelClass = "block text-sm font-semibold text-gray-800";
const inputClass =
  "mt-1.5 border border-gray-200 bg-white px-3.5 py-2.5 rounded-xl w-full text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:ring-2 focus:ring-[#006241]/25 focus:border-[#006241] transition font-normal";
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

const Field = ({ label, ...props }) => (
  <label className={labelClass}>
    {label}
    <input {...props} className={inputClass} />
  </label>
);

const Select = ({ label, options, ...props }) => (
  <label className={labelClass}>
    {label}
    <select {...props} className={inputClass}>
      {options.map(([value, text]) => (
        <option key={value} value={value}>{text}</option>
      ))}
    </select>
  </label>
);

function PillToggle({ checked, onChange, title, description }) {
  return (
    <label className="flex items-start justify-between gap-4 py-2 cursor-pointer">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-gray-900">{title}</p>
        <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">{description}</p>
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
  const [password, setPassword] = useState({ current: "", next: "", confirm: "" });
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState({ error: false, text: "" });

  useEffect(() => {
    if (!userId) return;
    fetch(`${API_BASE}/api/settings/${userId}`)
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((saved) => {
        const merged = { ...DEFAULT_SETTINGS, ...saved, school: saved.school || user?.school || "" };
        saveLocal(settingsKey(), merged);
        setPrefs(merged);
      })
      .catch(() => fail("Could not load your settings. Is the backend running?"));
  }, [userId]);

  const succeed = (text) => setStatus({ error: false, text });
  const fail = (text) => setStatus({ error: true, text });
  const setPref = (key, value) => setPrefs((prev) => ({ ...prev, [key]: value }));
  const pick = (keys) => Object.fromEntries(keys.map((key) => [key, prefs[key]]));

  const run = async (action) => {
    if (!userId) return fail("Please log in first.");
    setBusy(true);
    try {
      await action();
    } catch {
      fail(NETWORK_ERROR);
    } finally {
      setBusy(false);
    }
  };

  const applySaved = (data, keys) => {
    const merged = { ...prefs, ...Object.fromEntries(keys.map((key) => [key, data[key]])) };
    saveLocal(settingsKey(), merged);
    setPrefs(merged);
    return merged;
  };

  const name = account.name.trim();
  const profileBody = {
    full_name: account.name,
    email: account.email,
    currency: user?.currency || "PHP",
  };

  const persistPrefs = (keys, message) =>
    run(async () => {
      const { ok, data } = await put(`/api/settings/${userId}`, pick(keys));
      if (!ok) return fail(data.message || "Could not save.");
      applySaved(data, keys);
      notifyDataChanged();
      succeed(message);
    });

  const saveAccount = () =>
    run(async () => {
      const profile = await put(`/api/profile/${userId}`, profileBody);
      if (!profile.ok) return fail("Could not save. The email may already be in use.");

      const keys = ["nickname", "school"];
      const { ok, data } = await put(`/api/settings/${userId}`, pick(keys));
      if (!ok) return fail(data.message || "Could not save nickname and school.");

      const merged = applySaved(data, keys);
      syncUser({
        full_name: name,
        fullname: name,
        email: account.email.trim().toLowerCase(),
        school: merged.school,
      });
      notifyDataChanged();
      succeed("Account saved.");
    });

  const handleSaveAll = () =>
    run(async () => {
      await put(`/api/profile/${userId}`, profileBody).catch(() => {});
      const { ok, data } = await put(`/api/settings/${userId}`, prefs);
      if (!ok) return fail(data.message || "Could not save all changes.");

      const merged = applySaved(data, ALL_KEYS);
      syncUser({ full_name: name, fullname: name, school: merged.school });
      notifyDataChanged();
      succeed("All settings saved.");
    });

  const changePassword = (e) => {
    e.preventDefault();
    return run(async () => {
      if (password.next.length < 6) return fail("New password must be at least 6 characters.");
      if (password.next !== password.confirm) return fail("New passwords do not match.");

      const { ok, data } = await put(`/api/settings/${userId}/password`, {
        currentPassword: password.current,
        newPassword: password.next,
      });
      if (!ok) return fail(data.message || "Could not change the password.");
      setPassword({ current: "", next: "", confirm: "" });
      succeed("Password changed.");
    });
  };

  const handleLogout = () => {
    ["isLoggedIn", "tigomUser", "tigomToken", "tigom_token", "profile"].forEach((key) =>
      localStorage.removeItem(key)
    );
    ["tigomUser", "tigomToken"].forEach((key) => sessionStorage.removeItem(key));
    navigate("/login");
  };

  const btn = (label, props) => (
    <button type="button" disabled={busy || !userId} className={primaryButtonClass} {...props}>
      {label}
    </button>
  );
  const accountField = (key, label, props) => (
    <Field
      label={label}
      value={account[key]}
      onChange={(e) => setAccount({ ...account, [key]: e.target.value })}
      {...props}
    />
  );
  const prefField = (key, label, props) => (
    <Field label={label} value={prefs[key]} onChange={(e) => setPref(key, e.target.value)} {...props} />
  );
  const moneyField = (key, label) => prefField(key, label, { type: "number", min: "0" });
  const passwordField = ([key, label, autoComplete]) => (
    <Field
      key={key}
      label={label}
      type="password"
      required
      autoComplete={autoComplete}
      value={password[key]}
      onChange={(e) => setPassword({ ...password, [key]: e.target.value })}
    />
  );

  const approxDaily = Math.max(0, Math.round(Number(prefs.monthlyAllowance || 0) / 31));
  const chips = [
    prefs.monthlyAllowance !== "" && [
      "bg-[#EBF7F0] text-[#006241]",
      `Daily: ₱${approxDaily.toLocaleString("en-PH")}`,
    ],
    prefs.budgetLimit !== "" && [
      "bg-gray-100 text-gray-700",
      `Budget: ₱${Number(prefs.budgetLimit).toLocaleString("en-PH")}`,
    ],
  ].filter(Boolean);

  return (
    <main className="min-h-screen bg-[#F7F8F5] text-gray-900 px-6 sm:px-10 py-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-7">
          <div>
            <p className="uppercase tracking-[0.2em] text-xs font-semibold text-[#006241]">PREFERENCES</p>
            <h1 className="text-4xl font-bold text-gray-900 mt-1">Settings</h1>
            <p className="text-sm text-gray-500 mt-1">
              Adjust your account, budget limits, notifications, and security.
            </p>
          </div>
          {btn(<><Save size={16} />Save changes</>, { onClick: handleSaveAll })}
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
                {btn("Save account", { onClick: saveAccount })}
              </div>
            }
          >
            {!userId && <p className="text-sm text-gray-500">Log in to edit your account.</p>}
            {accountField("name", "Full name", { required: true, placeholder: "Your full name" })}
            {prefField("nickname", "Nickname")}
            {prefField("school", "School or campus")}
            {accountField("email", "Email", { type: "email", required: true })}
          </SectionCard>

          <SectionCard
            title="Money and budget"
            subtitle="Drives your allowance pacing, budget period, and savings goals."
            footer={
              <div className="flex justify-end">
                {btn("Save budget", {
                  onClick: () => persistPrefs(BUDGET_KEYS, "Budget preferences saved."),
                })}
              </div>
            }
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {moneyField("monthlyAllowance", "Monthly allowance (₱)")}
              {moneyField("budgetLimit", "Budget limit (₱)")}
            </div>

            {chips.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {chips.map(([color, text]) => (
                  <span key={text} className={`px-2.5 py-1 rounded-full text-xs font-semibold ${color}`}>
                    {text}
                  </span>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Select
                label="Budget period"
                value={prefs.budgetPeriod}
                onChange={(e) => setPref("budgetPeriod", e.target.value)}
                options={[["weekly", "Weekly"], ["monthly", "Monthly"]]}
              />
              <Select
                label="Month start"
                value={prefs.monthStartDay}
                onChange={(e) => setPref("monthStartDay", e.target.value)}
                options={[["1st", "1st of the month"], ["15th", "15th of the month"]]}
              />
            </div>

            {moneyField("savingsTarget", "Savings target (₱)")}
          </SectionCard>

          <SectionCard
            title="Notifications"
            subtitle="Reminders and alerts you want surfaced across your app."
            footer={
              <div className="flex justify-end">
                {btn("Save notifications", {
                  onClick: () => persistPrefs(TOGGLE_KEYS, "Notification preferences saved."),
                })}
              </div>
            }
          >
            <div className="divide-y divide-gray-100">
              {TOGGLES.map(([key, title, description]) => (
                <PillToggle
                  key={key}
                  checked={prefs[key]}
                  onChange={(val) => setPref(key, val)}
                  title={title}
                  description={description}
                />
              ))}
            </div>
          </SectionCard>

          <SectionCard title="Data and security" subtitle="Manage your password and session.">
            <form onSubmit={changePassword} className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">Change password</p>
              {passwordField(PASSWORD_FIELDS[0])}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {PASSWORD_FIELDS.slice(1).map(passwordField)}
              </div>
              {btn("Update password", { type: "submit" })}
            </form>

            <div className="pt-4 border-t border-gray-100 space-y-2.5">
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
