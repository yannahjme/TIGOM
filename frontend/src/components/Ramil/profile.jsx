import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, notifyDataChanged, onDataChanged } from "../../lib/api";

const API_BASE = "http://localhost:3001";

function getStoredUser() {
  try {
    const raw =
      localStorage.getItem("tigomUser") ||
      sessionStorage.getItem("tigomUser") ||
      localStorage.getItem("profile");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function ProfileInformation() {
  const navigate = useNavigate();

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const [profile, setProfile] = useState(() => {
    const saved = getStoredUser();
    return {
      id: saved?.id || saved?.user_id || null,
      name: saved?.full_name || saved?.fullname || saved?.name || "",
      email: saved?.email || "",
      school: saved?.school || "",
      joined: saved?.joined || saved?.created_at || "",
    };
  });

  // Live figures for the four boxes (all from the backend)
  const [stats, setStats] = useState(null);

  // SQLite saves UTC like "2026-12-15 12:50:33"; show it as a local date
  const formatJoined = (value) => {
    if (!value) return "—";
    const date = new Date(
      /^\d{4}-\d{2}-\d{2} \d/.test(value) ? `${value.replace(" ", "T")}Z` : value
    );
    return Number.isNaN(date.getTime())
      ? String(value)
      : date.toLocaleDateString("en-PH", { year: "numeric", month: "long", day: "numeric" });
  };

  useEffect(() => {
    const saved = getStoredUser();
    if (!saved) return;

    const userId = saved.id || saved.user_id;
    setProfile((prev) => ({
      ...prev,
      id: userId || prev.id,
      name: saved.full_name || saved.fullname || saved.name || prev.name,
      email: saved.email || prev.email,
      school: saved.school || prev.school,
      joined: saved.joined || saved.created_at || prev.joined,
    }));

    if (!userId) return;

    fetch(`${API_BASE}/api/profile/${userId}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const user = data?.user || data;
        if (!user) return;

        setProfile((prev) => ({
          ...prev,
          id: user.id || user.user_id || prev.id,
          name: user.full_name || user.fullname || user.name || prev.name,
          email: user.email || prev.email,
          school: user.school || prev.school,
          joined: user.joined || user.created_at || prev.joined,
        }));
      })
      .catch(() => {
        // Keep stored/local state if backend profile endpoint is offline
      });
  }, []);

  const userIdForStats = profile.id;

  const loadStats = useCallback(async () => {
    if (!userIdForStats) return;
    try {
      const data = await api(`/api/profile/${userIdForStats}`);
      setStats(data.stats);
      const settings = await api(`/api/settings/${userIdForStats}`);
      // School is kept in Settings (same value the Settings page edits)
      setProfile((prev) => ({ ...prev, school: settings.school || prev.school }));
    } catch {
      // Keep what is shown if the backend is offline
    }
  }, [userIdForStats]);

  useEffect(() => {
    loadStats();
    return onDataChanged(loadStats);
  }, [loadStats]);

  const handleChange = (e) => {
    setErrorMessage("");
    setStatusMessage("");
    setProfile((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const persistLocalUser = (updated) => {
    const existing = getStoredUser() || {};
    const merged = {
      ...existing,
      ...updated,
      full_name: updated.name,
      fullname: updated.name,
    };
    localStorage.setItem("tigomUser", JSON.stringify(merged));
    localStorage.setItem("profile", JSON.stringify(merged));
  };

  const handleSave = async () => {
    setSaving(true);
    setErrorMessage("");
    setStatusMessage("");

    try {
      if (!profile.id) throw new Error("Please log in again.");

      const { user: updatedUser } = await api(`/api/profile/${profile.id}`, {
        method: "PUT",
        body: {
          full_name: profile.name,
          email: profile.email,
          currency: getStoredUser()?.currency || "PHP",
        },
      });
      await api(`/api/settings/${profile.id}`, {
        method: "PUT",
        body: { school: profile.school },
      });

      const nextProfile = {
        ...profile,
        name: updatedUser.full_name || profile.name,
        email: updatedUser.email || profile.email,
      };
      setProfile(nextProfile);
      persistLocalUser(nextProfile);
      setStatusMessage("Profile saved.");
      setEditing(false);
      notifyDataChanged();
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    const saved = getStoredUser();
    if (saved) {
      setProfile((prev) => ({
        ...prev,
        name: saved.full_name || saved.fullname || saved.name || prev.name,
        email: saved.email || prev.email,
        school: saved.school || prev.school,
      }));
    }
    setErrorMessage("");
    setEditing(false);
  };

  const isProfileComplete = Boolean(
    profile.name.trim() && profile.email.trim() && profile.school.trim()
  );

  const peso = (n) =>
    `₱${Number(n || 0).toLocaleString("en-PH", { maximumFractionDigits: 2 })}`;
  const days = stats?.noSpendStreakDays ?? 0;
  const dash = (value) => (stats ? value : "—");

  return (
    <main className="p-6 sm:p-10">
      {/* HEADER */}
      <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
        <div>
          <p className="uppercase tracking-[4px] text-green-700 font-semibold text-sm">
            My Account
          </p>

          <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 mt-1">
            Profile
          </h1>

          <p className="text-gray-500 mt-2">
            Update your personal information to personalize your TIGOM experience.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          className="bg-green-700 text-white px-6 py-3.5 rounded-2xl font-semibold hover:bg-green-800 cursor-pointer"
        >
          Go to Dashboard →
        </button>
      </div>

      {statusMessage && (
        <div className="mb-6 rounded-2xl bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-800">
          {statusMessage}
        </div>
      )}

      {errorMessage && (
        <div className="mb-6 rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {errorMessage}
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        {/* PROFILE CARD */}
        <div className="lg:col-span-2 bg-white rounded-3xl border p-6 sm:p-8">
          <div className="flex flex-wrap justify-between items-start gap-4 mb-8">
            <div className="flex gap-5 items-start">
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-green-100 flex items-center justify-center text-3xl sm:text-4xl font-bold text-green-700 shrink-0">
                {profile.name.trim().charAt(0).toUpperCase() || "U"}
              </div>

              <div className="space-y-1.5">
                {editing ? (
                  <>
                    <input
                      type="text"
                      name="name"
                      value={profile.name}
                      onChange={handleChange}
                      placeholder="Full Name"
                      className="border p-2 rounded-lg mb-2 w-full"
                    />

                    <input
                      type="email"
                      name="email"
                      value={profile.email}
                      onChange={handleChange}
                      placeholder="Email Address"
                      className="border p-2 rounded-lg mb-2 w-full"
                    />

                    <input
                      type="text"
                      name="school"
                      value={profile.school}
                      onChange={handleChange}
                      placeholder="School / University"
                      className="border p-2 rounded-lg w-full"
                    />
                  </>
                ) : (
                  <>
                    <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">
                      {profile.name}
                    </h2>

                    <p className="text-gray-500">{profile.email}</p>

                    <p className="text-gray-500">
                      {profile.school || "No school added yet"}
                    </p>

                    <p className="text-gray-500 text-sm">
                      Joined {formatJoined(profile.joined)}
                    </p>
                  </>
                )}
              </div>
            </div>

            {editing ? (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleCancel}
                  disabled={saving}
                  className="border px-4 py-2 rounded-xl text-gray-700 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="bg-green-700 text-white px-5 py-2 rounded-xl hover:bg-green-800 disabled:opacity-60 cursor-pointer"
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="border px-5 py-2 rounded-xl hover:bg-gray-50 cursor-pointer"
              >
                Edit Profile
              </button>
            )}
          </div>

          {/* STATS */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-gray-100 p-5 rounded-2xl">
              <p className="text-sm text-gray-500">Spending This Month</p>
              <h3 className="text-3xl font-bold mt-2 text-gray-900">{dash(peso(stats?.spentThisMonth))}</h3>
            </div>

            <div className="bg-gray-100 p-5 rounded-2xl">
              <p className="text-sm text-gray-500">Current Balance</p>
              <h3 className="text-3xl font-bold mt-2 text-gray-900">{dash(peso(stats?.totalBalance))}</h3>
            </div>

            <div className="bg-gray-100 p-5 rounded-2xl">
              <p className="text-sm text-gray-500">No-Spend Streak</p>
              <h3 className="text-3xl font-bold mt-2 text-gray-900">{dash(`${days} ${days === 1 ? "Day" : "Days"}`)}</h3>
            </div>

            <div className="bg-gray-100 p-5 rounded-2xl">
              <p className="text-sm text-gray-500">Savings Goals</p>
              <h3 className="text-3xl font-bold mt-2 text-gray-900">{dash(stats?.savingsGoalsCount)}</h3>
            </div>
          </div>
        </div>

        {/* CHECKLIST */}
        <div className="bg-white border rounded-3xl p-6 sm:p-8">
          <h2 className="text-2xl font-bold mb-3 text-gray-900">
            Setup Checklist
          </h2>

          <p className="text-gray-500 mb-6">
            Complete these steps to finish your account.
          </p>

          <div className="space-y-4 text-gray-800">
            <div>✅ Account Created</div>
            <div>{isProfileComplete ? "✅" : "⭕"} Complete Profile</div>
            <div>{stats?.accountsCount > 0 ? "✅" : "⭕"} Add a Wallet</div>
            <div>{stats?.transactionsCount > 0 ? "✅" : "⭕"} Add First Entry</div>
            <div>{stats?.savingsGoalsCount > 0 ? "✅" : "⭕"} Add a Savings Goal</div>
          </div>
        </div>
      </div>

      {/* QUICK ACTIONS */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-8">
        <button
          type="button"
          onClick={() => navigate("/account-overview")}
          className="bg-white border rounded-2xl p-6 hover:shadow text-left cursor-pointer"
        >
          <h3 className="font-bold text-xl text-gray-900">Account Overview</h3>
          <p className="text-gray-500 mt-1">View accounts and status</p>
        </button>

        <button
          type="button"
          onClick={() => navigate("/budget-management")}
          className="bg-white border rounded-2xl p-6 hover:shadow text-left cursor-pointer"
        >
          <h3 className="font-bold text-xl text-gray-900">Budget & Allowance</h3>
          <p className="text-gray-500 mt-1">Daily allowance planning</p>
        </button>

        <button
          type="button"
          onClick={() => navigate("/savings")}
          className="bg-white border rounded-2xl p-6 hover:shadow text-left cursor-pointer"
        >
          <h3 className="font-bold text-xl text-gray-900">Savings Goals</h3>
          <p className="text-gray-500 mt-1">Track progress</p>
        </button>

        <button
          type="button"
          onClick={() => navigate("/notifications")}
          className="bg-white border rounded-2xl p-6 hover:shadow text-left cursor-pointer"
        >
          <h3 className="font-bold text-xl text-gray-900">Notifications</h3>
          <p className="text-gray-500 mt-1">Alerts and preferences</p>
        </button>
      </div>
    </main>
  );
}