import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const API_URL = "http://localhost:3001";

export default function Profile() {
  const navigate = useNavigate();

  const [profile, setProfile] = useState({
    name: "ram putrido",
    plan: "Student plan",
    email: "ramputrido08@gmail.com",
    campus: "Student Campus",
    joinedAt: "2026-12-15 07:26:01",
    spentThisMonth: 0,
    remaining: 0,
    noSpendStreakDays: 0,
    savingsGoalsCount: 0,
    transactionsCount: 0,
    accountsCount: 1,
    profileCompleted: true,
  });

  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(profile.name);
  const [editCampus, setEditCampus] = useState(profile.campus);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const rawUser =
      localStorage.getItem("tigomUser") || sessionStorage.getItem("tigomUser");

    if (rawUser) {
      try {
        const parsed = JSON.parse(rawUser);
        const userObj = parsed.user || parsed;
        setProfile((prev) => ({
          ...prev,
          name: userObj.name || userObj.fullName || prev.name,
          email: userObj.email || prev.email,
          campus: userObj.campus || prev.campus,
          joinedAt: userObj.createdAt || userObj.joinedAt || prev.joinedAt,
        }));
        setEditName(userObj.name || userObj.fullName || "ram putrido");
        setEditCampus(userObj.campus || "Student Campus");
      } catch {
        // Keep default profile values if storage entry isn't JSON
      }
    }

    const token =
      localStorage.getItem("tigomToken") || sessionStorage.getItem("tigomToken");
    if (!token) return;

    fetch(`${API_URL}/api/profile`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data) return;
        const user = data.user || data;
        setProfile((prev) => ({
          ...prev,
          name: user.name || prev.name,
          email: user.email || prev.email,
          campus: user.campus || prev.campus,
          plan: user.plan || prev.plan,
          spentThisMonth: user.spentThisMonth ?? prev.spentThisMonth,
          remaining: user.remaining ?? prev.remaining,
          noSpendStreakDays: user.noSpendStreakDays ?? prev.noSpendStreakDays,
          savingsGoalsCount: user.savingsGoalsCount ?? prev.savingsGoalsCount,
          transactionsCount: user.transactionsCount ?? prev.transactionsCount,
          accountsCount: user.accountsCount ?? prev.accountsCount,
        }));
      })
      .catch(() => {
        // Fallback to local state when offline or endpoint is not yet active
      });
  }, []);

  const initials = (profile.name || "RP")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);

    const updated = {
      ...profile,
      name: editName.trim() || profile.name,
      campus: editCampus.trim() || profile.campus,
      profileCompleted: true,
    };

    setProfile(updated);
    localStorage.setItem("tigomUser", JSON.stringify(updated));
    setIsEditing(false);
    setSaving(false);
  };

  const quickTiles = [
    {
      title: "Categories",
      subtitle: "Manage limits",
      icon: "🏷️",
      onClick: () => navigate("/dashboard"),
    },
    {
      title: "Allowance & Baon",
      subtitle: "Per-day budget",
      icon: "👛",
      onClick: () => navigate("/dashboard"),
    },
    {
      title: "Savings Goals",
      subtitle: "Wishlist progress",
      icon: "🐷",
      onClick: () => navigate("/dashboard"),
    },
    {
      title: "Settings",
      subtitle: "Notifications and data",
      icon: "⚙️",
      onClick: () => navigate("/notifications"),
    },
  ];

  return (
    <div className="min-h-screen bg-[#F7F8F5] text-gray-900 px-8 py-7">
      <div className="max-w-6xl mx-auto">
        {/* Top Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 mb-7">
          <div>
            <p className="uppercase tracking-[0.2em] text-xs font-semibold text-gray-500">
              YOUR ACCOUNT
            </p>
            <h1 className="text-4xl font-bold text-gray-900 mt-1">Profile</h1>
            <p className="text-sm text-gray-500 mt-1">
              This is the information TIGOM uses to personalize your dashboard.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate("/account-overview")}
              className="px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-sm font-semibold text-gray-800 hover:bg-gray-50 transition flex items-center gap-2"
            >
              <span>👥</span>
              <span>All Accounts ({profile.accountsCount})</span>
            </button>

            <button
              type="button"
              onClick={() => navigate("/dashboard")}
              className="px-5 py-2.5 rounded-xl bg-[#006241] hover:bg-[#004f34] text-white text-sm font-semibold transition flex items-center gap-2"
            >
              <span>Go to dashboard</span>
              <span>→</span>
            </button>
          </div>
        </div>

        {/* Main Two-Column Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
          {/* Left Profile Summary Card */}
          <div className="lg:col-span-7 bg-white border border-gray-200/80 rounded-2xl p-6 shadow-2xs">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 rounded-2xl bg-[#E8F3EE] text-[#006241] font-bold text-lg flex items-center justify-center shrink-0">
                  {initials}
                </div>

                <div>
                  <h2 className="text-2xl font-bold text-gray-900 leading-snug">
                    {profile.name}
                  </h2>
                  <span className="inline-flex items-center gap-1.5 mt-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#EBF7F0] text-[#006241] border border-emerald-200">
                    <span>🎓</span>
                    <span>{profile.plan}</span>
                  </span>

                  <p className="text-sm text-gray-500 mt-2">{profile.email}</p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {profile.campus} · Joined {profile.joinedAt}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsEditing((prev) => !prev)}
                className="px-3.5 py-2 rounded-xl border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition flex items-center gap-1.5"
              >
                <span>✏️</span>
                <span>{isEditing ? "Cancel" : "Edit profile"}</span>
              </button>
            </div>

            {isEditing && (
              <form
                onSubmit={handleSaveProfile}
                className="mt-4 pt-4 border-t border-gray-100 grid grid-cols-1 sm:grid-cols-2 gap-3"
              >
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="Full name"
                  className="border border-gray-300 rounded-xl px-3.5 py-2 text-sm outline-none focus:ring-2 focus:ring-[#006241]"
                />
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={editCampus}
                    onChange={(e) => setEditCampus(e.target.value)}
                    placeholder="Campus / School"
                    className="flex-1 border border-gray-300 rounded-xl px-3.5 py-2 text-sm outline-none focus:ring-2 focus:ring-[#006241]"
                  />
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-4 py-2 rounded-xl bg-[#006241] text-white text-sm font-semibold hover:bg-[#004f34] transition"
                  >
                    {saving ? "Saving..." : "Save"}
                  </button>
                </div>
              </form>
            )}

            {/* 4 Inner Metric Boxes */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
              <div className="rounded-xl bg-[#F8F9F7] border border-gray-100 p-3.5">
                <p className="uppercase text-[10px] font-semibold tracking-wider text-gray-400">
                  SPENT THIS MONTH
                </p>
                <p className="text-xl font-bold text-gray-900 mt-1">
                  ₱{profile.spentThisMonth.toLocaleString()}
                </p>
              </div>

              <div className="rounded-xl bg-[#F8F9F7] border border-gray-100 p-3.5">
                <p className="uppercase text-[10px] font-semibold tracking-wider text-gray-400">
                  REMAINING
                </p>
                <p className="text-xl font-bold text-gray-900 mt-1">
                  ₱{profile.remaining.toLocaleString()}
                </p>
              </div>

              <div className="rounded-xl bg-[#F8F9F7] border border-gray-100 p-3.5">
                <p className="uppercase text-[10px] font-semibold tracking-wider text-gray-400">
                  NO-SPEND STREAK
                </p>
                <p className="text-xl font-bold text-gray-900 mt-1">
                  {profile.noSpendStreakDays}{" "}
                  {profile.noSpendStreakDays === 1 ? "day" : "days"}
                </p>
              </div>

              <div className="rounded-xl bg-[#F8F9F7] border border-gray-100 p-3.5">
                <p className="uppercase text-[10px] font-semibold tracking-wider text-gray-400">
                  SAVINGS GOALS
                </p>
                <p className="text-xl font-bold text-gray-900 mt-1">
                  {profile.savingsGoalsCount}
                </p>
              </div>
            </div>
          </div>

          {/* Right Setup Checklist Card */}
          <div className="lg:col-span-5 bg-white border border-gray-200/80 rounded-2xl p-6 shadow-2xs flex flex-col justify-between">
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                Setup checklist
              </h2>
              <p className="text-sm text-gray-500 mt-0.5">
                Three steps to keep your tracking organized.
              </p>

              <div className="mt-5 space-y-4">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 w-5 h-5 rounded-full bg-emerald-100 text-[#006241] text-xs font-bold flex items-center justify-center shrink-0">
                    ✓
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-gray-900">
                      Account created
                    </p>
                    <p className="text-xs text-gray-500">
                      Connected to your TIGOM account
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <span className="mt-0.5 w-5 h-5 rounded-full bg-emerald-100 text-[#006241] text-xs font-bold flex items-center justify-center shrink-0">
                    ✓
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-gray-900">
                      Profile completed
                    </p>
                    <p className="text-xs text-gray-500">Name and details</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <span className="mt-0.5 w-5 h-5 rounded-full bg-emerald-100 text-[#006241] text-xs font-bold flex items-center justify-center shrink-0">
                    ✓
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-gray-900">
                      Expenses recorded
                    </p>
                    <p className="text-xs text-gray-500">
                      {profile.transactionsCount}{" "}
                      {profile.transactionsCount === 1
                        ? "transaction"
                        : "transactions"}{" "}
                      so far
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom 4 Quick Action Tiles */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {quickTiles.map((tile) => (
            <button
              key={tile.title}
              type="button"
              onClick={tile.onClick}
              className="bg-white border border-gray-200/80 hover:border-[#006241]/40 rounded-2xl p-4 text-left flex items-center justify-between transition shadow-2xs"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-[#EBF7F0] flex items-center justify-center text-lg shrink-0">
                  {tile.icon}
                </div>
                <div>
                  <p className="text-sm font-bold text-gray-900">{tile.title}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{tile.subtitle}</p>
                </div>
              </div>
              <span className="text-gray-400 text-sm">›</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}