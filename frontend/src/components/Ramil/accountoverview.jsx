import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Check,
  ChevronRight,
  Edit3,
  Eye,
  PiggyBank,
  Plus,
  Save,
  Settings,
  Tag,
  UserCheck,
  Users,
  Wallet,
  X,
} from "lucide-react";

const API_URL = "http://localhost:3001";
const STORAGE_KEY = "tigom_accounts_v1";
const ACTIVE_ID_KEY = "tigom_active_account_id_v1";

const DEFAULT_ACCOUNTS = [
  {
    id: "maria-demo",
    name: "Maria Santos",
    plan: "Student plan",
    isDemo: true,
    email: "maria.santos@pup.edu.ph",
    school: "PUP Main Campus",
    joinedDate: "Aug 12, 2026",
    gastosNgayongBuwan: 3935,
    natitira: 365,
    noSpendStreakDays: 1,
    iponGoalsCount: 3,
    transactionsCount: 32,
    accountVerified: true,
    profileCompleted: true,
  },
];

function getStoredSessionUser() {
  try {
    const raw =
      localStorage.getItem("tigomUser") || sessionStorage.getItem("tigomUser");
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (_) {
    return null;
  }
}

function normalizeUserToAccount(apiUser, stats = {}, fallback = {}) {
  const userId = apiUser?.id ?? apiUser?.user_id ?? fallback?.id ?? "session-user";
  const name =
    apiUser?.full_name ||
    apiUser?.fullname ||
    apiUser?.name ||
    fallback?.name ||
    "TIGOM User";

  return {
    id: String(userId),
    userId,
    name,
    plan: apiUser?.plan || fallback?.plan || "Student plan",
    isDemo: false,
    email: apiUser?.email || fallback?.email || "",
    school: apiUser?.school || fallback?.school || "Student Campus",
    currency: apiUser?.currency || fallback?.currency || "PHP",
    joinedDate:
      apiUser?.created_at ||
      fallback?.joinedDate ||
      new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "2-digit",
        year: "numeric",
      }),
    gastosNgayongBuwan:
      stats.totalExpenses !== undefined
        ? Number(stats.totalExpenses) || 0
        : Number(fallback?.gastosNgayongBuwan) || 0,
    natitira:
      stats.totalBalance !== undefined
        ? Number(stats.totalBalance) || 0
        : Number(fallback?.natitira) || 0,
    noSpendStreakDays: Number(fallback?.noSpendStreakDays) || 0,
    iponGoalsCount: Number(fallback?.iponGoalsCount) || 0,
    transactionsCount: Number(fallback?.transactionsCount) || 0,
    accountVerified: true,
    profileCompleted: Boolean(name),
  };
}

function getInitials(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "TG";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatPeso(amount = 0) {
  return `₱${Number(amount || 0).toLocaleString("en-PH")}`;
}

export default function AccountOverview({
  onGoToDashboard,
  onNavigateSection,
  onOpenLogin,
}) {
  const navigate = useNavigate();
  const sessionUser = useMemo(() => getStoredSessionUser(), []);

  const [accounts, setAccounts] = useState(() => {
    if (sessionUser) {
      return [normalizeUserToAccount(sessionUser)];
    }
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (_) {}
    return DEFAULT_ACCOUNTS;
  });

  const [activeId, setActiveId] = useState(() => {
    if (sessionUser) {
      return String(sessionUser.id ?? sessionUser.user_id ?? "session-user");
    }
    try {
      return localStorage.getItem(ACTIVE_ID_KEY) || DEFAULT_ACCOUNTS[0].id;
    } catch (_) {
      return DEFAULT_ACCOUNTS[0].id;
    }
  });

  const [showAllAccountsModal, setShowAllAccountsModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [showAddAccountForm, setShowAddAccountForm] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  const activeAccount = useMemo(
    () => accounts.find((acc) => String(acc.id) === String(activeId)) || accounts[0],
    [accounts, activeId]
  );

  const [draft, setDraft] = useState(activeAccount);
  const [newAccountForm, setNewAccountForm] = useState({
    name: "",
    email: "",
    school: "",
    plan: "Student plan",
    gastosNgayongBuwan: 0,
    natitira: 0,
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(accounts));
    } catch (_) {}
  }, [accounts]);

  useEffect(() => {
    if (!activeAccount) return;
    try {
      localStorage.setItem(ACTIVE_ID_KEY, String(activeAccount.id));
    } catch (_) {}
    setDraft(activeAccount);
    setIsEditing(false);
  }, [activeAccount]);

  // Fetch real profile & stats from SQLite backend when a logged-in user ID exists
  useEffect(() => {
    const numericId = Number(activeAccount?.userId || activeAccount?.id);
    if (!numericId || activeAccount?.isDemo) return;

    let cancelled = false;

    async function loadBackendProfile() {
      try {
        const res = await fetch(`${API_URL}/api/profile/${numericId}`);
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled || !data?.user) return;

        const updated = normalizeUserToAccount(
          data.user,
          data.stats || {},
          activeAccount
        );

        setAccounts((prev) =>
          prev.map((acc) => (String(acc.id) === String(updated.id) ? updated : acc))
        );

        localStorage.setItem("tigomUser", JSON.stringify(data.user));
      } catch (_) {
        // Keep current account state if backend is unreachable
      }
    }

    loadBackendProfile();
    return () => {
      cancelled = true;
    };
  }, [activeAccount?.id, activeAccount?.userId, activeAccount?.isDemo]);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(""), 2800);
  };

  const handleLoginAction = () => {
    if (onOpenLogin) {
      onOpenLogin();
    } else {
      navigate("/login");
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    const cleanedName = draft.name.trim() || "Untitled Student";
    const cleanedEmail = draft.email.trim();
    const cleanedSchool = draft.school.trim();

    const updatedAccount = {
      ...draft,
      name: cleanedName,
      email: cleanedEmail,
      school: cleanedSchool,
      isDemo: false,
      profileCompleted: Boolean(cleanedName && cleanedSchool),
      gastosNgayongBuwan: Number(draft.gastosNgayongBuwan) || 0,
      natitira: Number(draft.natitira) || 0,
      noSpendStreakDays: Number(draft.noSpendStreakDays) || 0,
      iponGoalsCount: Number(draft.iponGoalsCount) || 0,
      transactionsCount: Number(draft.transactionsCount) || 0,
    };

    const numericId = Number(updatedAccount.userId || updatedAccount.id);
    if (numericId && !activeAccount.isDemo) {
      try {
        const res = await fetch(`${API_URL}/api/profile/${numericId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            full_name: cleanedName,
            email: cleanedEmail,
            currency: updatedAccount.currency || "PHP",
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data?.user) {
            localStorage.setItem("tigomUser", JSON.stringify(data.user));
          }
        }
      } catch (_) {
        // Still update local state so UI reflects edits immediately
      }
    }

    setAccounts((prev) =>
      prev.map((acc) => (String(acc.id) === String(updatedAccount.id) ? updatedAccount : acc))
    );
    setIsEditing(false);
    showToast("Na-save ang pagbabago sa profile!");
  };

  const handleSelectAccount = (id) => {
    setActiveId(id);
    setShowAllAccountsModal(false);
    const chosen = accounts.find((a) => String(a.id) === String(id));
    if (chosen) showToast(`Lumipat sa account ni ${chosen.name}`);
  };

  const handleCreateAccount = (e) => {
    e.preventDefault();
    if (!newAccountForm.name.trim() || !newAccountForm.email.trim()) return;

    const created = {
      id: `acc-${Date.now()}`,
      name: newAccountForm.name.trim(),
      email: newAccountForm.email.trim(),
      school: newAccountForm.school.trim() || "Student Campus",
      plan: newAccountForm.plan || "Student plan",
      isDemo: false,
      joinedDate: new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "2-digit",
        year: "numeric",
      }),
      gastosNgayongBuwan: Number(newAccountForm.gastosNgayongBuwan) || 0,
      natitira: Number(newAccountForm.natitira) || 0,
      noSpendStreakDays: 0,
      iponGoalsCount: 1,
      transactionsCount: 0,
      accountVerified: true,
      profileCompleted: Boolean(newAccountForm.school.trim()),
    };

    setAccounts((prev) => [created, ...prev]);
    setActiveId(created.id);
    setShowAddAccountForm(false);
    setShowAllAccountsModal(false);
    setNewAccountForm({
      name: "",
      email: "",
      school: "",
      plan: "Student plan",
      gastosNgayongBuwan: 0,
      natitira: 0,
    });
    showToast(`Nagdagdag at lumipat sa account ni ${created.name}`);
  };

  const quickLinks = [
    {
      key: "categories",
      title: "Categories",
      subtitle: "Ayusin ang limits",
      icon: Tag,
    },
    {
      key: "allowance",
      title: "Allowance & Baon",
      subtitle: "Per-day budget",
      icon: Wallet,
    },
    {
      key: "ipon-goals",
      title: "Ipon Goals",
      subtitle: "Wishlist progress",
      icon: PiggyBank,
    },
    {
      key: "settings",
      title: "Settings",
      subtitle: "Notifications at data",
      icon: Settings,
    },
  ];

  return (
    <div className="min-h-screen bg-[#faf9f5] text-[#17231d] px-4 sm:px-8 py-6">
      <div className="max-w-6xl mx-auto space-y-5">
        {/* Toast Feedback */}
        {toastMessage && (
          <div className="fixed bottom-5 right-5 z-50 bg-[#0d6b43] text-white text-xs sm:text-sm font-medium px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2">
            <Check className="w-4 h-4" />
            <span>{toastMessage}</span>
          </div>
        )}

        {/* Top Demo / Account Banner */}
        {activeAccount.isDemo && (
          <div className="w-full rounded-xl bg-[#fff8e6] border border-[#f2d388] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs sm:text-sm text-[#5c4512]">
              <Eye className="w-4 h-4 text-[#b45309] shrink-0" />
              <span>
                Demo preview ito gamit ang sample account. Mag-log in para maging iyo ang data.
              </span>
            </div>
            <button
              type="button"
              onClick={handleLoginAction}
              className="px-3.5 py-1.5 rounded-lg bg-[#d97706] hover:bg-[#b45309] text-white text-xs font-semibold transition cursor-pointer"
            >
              Mag-log in
            </button>
          </div>
        )}

        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-1">
          <div>
            <p className="text-[11px] font-bold tracking-[0.12em] uppercase text-[#0f764a]">
              IYONG ACCOUNT
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-[#111815] mt-0.5">
              Profile
            </h1>
            <p className="text-sm text-[#5c6862] mt-1">
              Ito ang impormasyong ginagamit ng TIGOM para i-personalize ang dashboard mo.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setShowAllAccountsModal(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-white border border-[#e3e7e4] hover:bg-[#f2f5f3] text-[#1d2923] text-xs sm:text-sm font-medium transition cursor-pointer"
            >
              <Users className="w-4 h-4 text-[#0f764a]" />
              <span>Lahat ng Accounts ({accounts.length})</span>
            </button>

            <button
              type="button"
              onClick={() =>
                onGoToDashboard
                  ? onGoToDashboard(activeAccount)
                  : navigate("/dashboard")
              }
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0a6b43] hover:bg-[#085636] text-white text-xs sm:text-sm font-semibold shadow-sm transition cursor-pointer"
            >
              <span>Pumunta sa dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Main 2-Column Grid: Profile Summary Card + Setup Checklist */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Card (7 cols): Profile Details & Metrics */}
          <section className="lg:col-span-7 bg-white rounded-2xl border border-[#e6eae7] p-5 sm:p-6 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
            {!isEditing ? (
              <>
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div className="w-16 h-16 rounded-2xl bg-[#e7f3ec] text-[#0b6b43] font-bold text-xl flex items-center justify-center shrink-0">
                      {getInitials(activeAccount.name)}
                    </div>

                    <div>
                      <h2 className="text-lg font-bold text-[#141d19]">
                        {activeAccount.name}
                      </h2>

                      <div className="flex flex-wrap items-center gap-2 mt-1.5">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#eaf6ef] text-[#0f764a]">
                          <UserCheck className="w-3.5 h-3.5" />
                          {activeAccount.plan}
                        </span>

                        {activeAccount.isDemo && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#fff4d6] text-[#9a5b13]">
                            <Eye className="w-3 h-3" />
                            Demo preview
                          </span>
                        )}
                      </div>

                      <p className="text-xs sm:text-sm text-[#56625c] mt-2">
                        {activeAccount.email}
                      </p>
                      <p className="text-xs text-[#738079] mt-0.5">
                        {activeAccount.school} · Joined {activeAccount.joinedDate}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setDraft(activeAccount);
                      setIsEditing(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-[#dfe4e1] hover:bg-[#f6f8f7] text-[#1d2923] text-xs font-semibold self-start transition cursor-pointer shrink-0"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-[#4a5750]" />
                    <span>I-edit ang profile</span>
                  </button>
                </div>

                {/* 4 Metric Sub-Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
                  <div className="rounded-xl bg-[#f7f7f4] p-3.5">
                    <p className="text-[10px] font-bold tracking-wider uppercase text-[#6a7670] leading-tight">
                      GASTOS NGAYONG BUWAN
                    </p>
                    <p className="text-base font-bold text-[#151e1a] mt-2">
                      {formatPeso(activeAccount.gastosNgayongBuwan)}
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#f7f7f4] p-3.5">
                    <p className="text-[10px] font-bold tracking-wider uppercase text-[#6a7670] leading-tight">
                      NATITIRA
                    </p>
                    <p className="text-base font-bold text-[#151e1a] mt-2">
                      {formatPeso(activeAccount.natitira)}
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#f7f7f4] p-3.5">
                    <p className="text-[10px] font-bold tracking-wider uppercase text-[#6a7670] leading-tight">
                      NO-SPEND STREAK
                    </p>
                    <p className="text-base font-bold text-[#151e1a] mt-2">
                      {activeAccount.noSpendStreakDays} araw
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#f7f7f4] p-3.5">
                    <p className="text-[10px] font-bold tracking-wider uppercase text-[#6a7670] leading-tight">
                      IPON GOALS
                    </p>
                    <p className="text-base font-bold text-[#151e1a] mt-2">
                      {activeAccount.iponGoalsCount}
                    </p>
                  </div>
                </div>
              </>
            ) : (
              <form onSubmit={handleSaveEdit} className="space-y-4">
                <div className="flex items-center justify-between border-b border-[#edf0ee] pb-3">
                  <div>
                    <h2 className="text-base font-bold text-[#141d19]">
                      I-edit ang Account Profile
                    </h2>
                    <p className="text-xs text-[#64706a]">
                      I-update ang detalye at budget metrics ng account na ito.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="p-1.5 rounded-lg text-[#64706a] hover:bg-[#f2f5f3] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-[#2b3731] mb-1">
                      Buong Pangalan
                    </label>
                    <input
                      type="text"
                      required
                      value={draft.name}
                      onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-[#fafaf8] border border-[#d7ded9] text-sm focus:outline-none focus:border-[#0a6b43]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#2b3731] mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      value={draft.email}
                      onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-[#fafaf8] border border-[#d7ded9] text-sm focus:outline-none focus:border-[#0a6b43]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#2b3731] mb-1">
                      School / Campus
                    </label>
                    <input
                      type="text"
                      value={draft.school}
                      onChange={(e) => setDraft({ ...draft, school: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-[#fafaf8] border border-[#d7ded9] text-sm focus:outline-none focus:border-[#0a6b43]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#2b3731] mb-1">
                      Plan Type
                    </label>
                    <select
                      value={draft.plan}
                      onChange={(e) => setDraft({ ...draft, plan: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-[#fafaf8] border border-[#d7ded9] text-sm focus:outline-none focus:border-[#0a6b43]"
                    >
                      <option value="Student plan">Student plan</option>
                      <option value="Scholar plan">Scholar plan</option>
                      <option value="Dormer budget plan">Dormer budget plan</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#2b3731] mb-1">
                      Gastos Ngayong Buwan (₱)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={draft.gastosNgayongBuwan}
                      onChange={(e) =>
                        setDraft({ ...draft, gastosNgayongBuwan: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#fafaf8] border border-[#d7ded9] text-sm focus:outline-none focus:border-[#0a6b43]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#2b3731] mb-1">
                      Natitira (₱)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={draft.natitira}
                      onChange={(e) => setDraft({ ...draft, natitira: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-[#fafaf8] border border-[#d7ded9] text-sm focus:outline-none focus:border-[#0a6b43]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#2b3731] mb-1">
                      No-Spend Streak (araw)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={draft.noSpendStreakDays}
                      onChange={(e) =>
                        setDraft({ ...draft, noSpendStreakDays: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#fafaf8] border border-[#d7ded9] text-sm focus:outline-none focus:border-[#0a6b43]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#2b3731] mb-1">
                      Ipon Goals Count
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={draft.iponGoalsCount}
                      onChange={(e) =>
                        setDraft({ ...draft, iponGoalsCount: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#fafaf8] border border-[#d7ded9] text-sm focus:outline-none focus:border-[#0a6b43]"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="px-4 py-2 rounded-lg border border-[#dce2de] text-xs sm:text-sm font-medium text-[#3f4c46] hover:bg-[#f5f7f6] cursor-pointer"
                  >
                    Kanselahin
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0a6b43] hover:bg-[#085636] text-white text-xs sm:text-sm font-semibold cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>I-save ang Profile</span>
                  </button>
                </div>
              </form>
            )}
          </section>

          {/* Right Card (5 cols): Setup Checklist */}
          <aside className="lg:col-span-5 bg-white rounded-2xl border border-[#e6eae7] p-5 sm:p-6 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
            <h2 className="text-lg font-bold text-[#141d19]">Setup checklist</h2>
            <p className="text-xs sm:text-sm text-[#637069] mt-0.5">
              Tatlong hakbang para maging maayos ang tracking mo.
            </p>

            <ul className="mt-5 space-y-4">
              <li className="flex items-start gap-3.5">
                <span className="w-6 h-6 rounded-full bg-[#e6f5ec] text-[#0c7a4b] flex items-center justify-center shrink-0 mt-0.5">
                  <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-[#18221d]">
                    Nagawa ang account
                  </p>
                  <p className="text-xs text-[#6d7a73] mt-0.5">
                    Naka-connect sa TIGOM account
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-3.5">
                <span className="w-6 h-6 rounded-full bg-[#e6f5ec] text-[#0c7a4b] flex items-center justify-center shrink-0 mt-0.5">
                  <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-[#18221d]">
                    Nakumpleto ang profile
                  </p>
                  <p className="text-xs text-[#6d7a73] mt-0.5">
                    Pangalan at detalye
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-3.5">
                <span className="w-6 h-6 rounded-full bg-[#e6f5ec] text-[#0c7a4b] flex items-center justify-center shrink-0 mt-0.5">
                  <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-[#18221d]">
                    May naitalang gastos
                  </p>
                  <p className="text-xs text-[#6d7a73] mt-0.5">
                    {activeAccount.transactionsCount} transactions na
                  </p>
                </div>
              </li>
            </ul>
          </aside>
        </div>

        {/* Bottom 4 Quick-Action Navigation Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-1">
          {quickLinks.map((item) => {
            const IconComponent = item.icon;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() =>
                  onNavigateSection
                    ? onNavigateSection(item.key)
                    : showToast(`Binubuksan ang ${item.title}`)
                }
                className="w-full text-left bg-white hover:bg-[#fcfdfb] border border-[#e6eae7] hover:border-[#cdd6d0] rounded-2xl p-4 flex items-center justify-between gap-3 transition shadow-[0_1px_2px_rgba(16,24,40,0.02)] cursor-pointer"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#eaf6ef] text-[#0f764a] flex items-center justify-center shrink-0">
                    <IconComponent className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#151e1a] truncate">
                      {item.title}
                    </p>
                    <p className="text-xs text-[#6d7a73] truncate mt-0.5">
                      {item.subtitle}
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#8a9690] shrink-0" />
              </button>
            );
          })}
        </section>

        {/* All Accounts Switcher Modal */}
        {showAllAccountsModal && (
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[1px] flex items-center justify-center p-4">
            <div className="w-full max-w-lg bg-white rounded-2xl border border-[#e3e8e5] p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-[#edf0ee] pb-3">
                <div>
                  <h3 className="text-base font-bold text-[#141d19]">
                    Lahat ng TIGOM Accounts
                  </h3>
                  <p className="text-xs text-[#637069]">
                    Pumili ng account na gagamitin o magdagdag ng bagong account.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowAllAccountsModal(false);
                    setShowAddAccountForm(false);
                  }}
                  className="p-1.5 rounded-lg text-[#637069] hover:bg-[#f2f5f3] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="max-h-64 overflow-y-auto space-y-2.5 pr-1">
                {accounts.map((acc) => {
                  const isCurrent = String(acc.id) === String(activeAccount.id);
                  return (
                    <div
                      key={acc.id}
                      onClick={() => handleSelectAccount(acc.id)}
                      className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 transition cursor-pointer ${
                        isCurrent
                          ? "bg-[#eef8f2] border-[#0a6b43]"
                          : "bg-[#fafaf7] border-[#e5e9e6] hover:bg-[#f3f6f4]"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-[#dcefe3] text-[#0a6b43] font-bold text-sm flex items-center justify-center shrink-0">
                          {getInitials(acc.name)}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-bold text-[#141d19] truncate">
                              {acc.name}
                            </p>
                            {acc.isDemo && (
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#fff3d1] text-[#9a5b13]">
                                Demo
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#5c6862] truncate">
                            {acc.email} · {acc.school}
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <p className="text-xs font-bold text-[#0a6b43]">
                          {formatPeso(acc.natitira)} natitira
                        </p>
                        <p className="text-[11px] text-[#6d7a73]">
                          {isCurrent ? "Active ngayon" : "Piliin"}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {!showAddAccountForm ? (
                <button
                  type="button"
                  onClick={() => setShowAddAccountForm(true)}
                  className="w-full py-2.5 px-4 rounded-xl border border-dashed border-[#0a6b43] text-[#0a6b43] hover:bg-[#eef8f2] text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Magdagdag ng Bagong Account</span>
                </button>
              ) : (
                <form
                  onSubmit={handleCreateAccount}
                  className="p-4 rounded-xl bg-[#f7f9f8] border border-[#e0e6e2] space-y-3"
                >
                  <p className="text-xs font-bold text-[#141d19]">Bagong Account</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      required
                      placeholder="Pangalan"
                      value={newAccountForm.name}
                      onChange={(e) =>
                        setNewAccountForm({ ...newAccountForm, name: e.target.value })
                      }
                      className="px-3 py-2 rounded-lg bg-white border border-[#d6ddd8] text-xs"
                    />
                    <input
                      type="email"
                      required
                      placeholder="Email"
                      value={newAccountForm.email}
                      onChange={(e) =>
                        setNewAccountForm({ ...newAccountForm, email: e.target.value })
                      }
                      className="px-3 py-2 rounded-lg bg-white border border-[#d6ddd8] text-xs"
                    />
                    <input
                      type="text"
                      placeholder="School / Campus"
                      value={newAccountForm.school}
                      onChange={(e) =>
                        setNewAccountForm({ ...newAccountForm, school: e.target.value })
                      }
                      className="px-3 py-2 rounded-lg bg-white border border-[#d6ddd8] text-xs"
                    />
                    <input
                      type="number"
                      min="0"
                      placeholder="Natitira (₱)"
                      value={newAccountForm.natitira || ""}
                      onChange={(e) =>
                        setNewAccountForm({
                          ...newAccountForm,
                          natitira: e.target.value,
                        })
                      }
                      className="px-3 py-2 rounded-lg bg-white border border-[#d6ddd8] text-xs"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddAccountForm(false)}
                      className="px-3 py-1.5 rounded-lg text-xs text-[#55625c] hover:bg-[#e9eeeb] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-3.5 py-1.5 rounded-lg bg-[#0a6b43] text-white text-xs font-semibold cursor-pointer"
                    >
                      Save Account
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}