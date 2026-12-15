import React, { useCallback, useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { api, onDataChanged } from "../../lib/api";
import { loadSavedAvatar } from "../../utils/avatarStorage";
import {
  Home,
  User,
  Users,
  PlusCircle,
  Tag,
  FileText,
  Wallet,
  HandCoins,
  Goal,
  BarChart3,
  Settings,
  LogOut,
} from "lucide-react";

const menuItems = [
  { name: "Dashboard", path: "/dashboard", icon: Home, ready: true },
  { name: "Profile", path: "/profile", icon: User, ready: true },
  { name: "Account Overview", path: "/account-overview", icon: Users, ready: true },
  { name: "Add Expense", path: "/add-expense", icon: PlusCircle, ready: true },
  { name: "Categories", path: "/categories", icon: Tag, ready: true },
  { name: "Transaction History", path: "/transactions", icon: FileText, ready: true },
  { name: "Allowance & Budget", path: "/budget-management", icon: Wallet, ready: true },
  { name: "Debt Tracker", path: "/debt-tracker", icon: HandCoins, ready: true },
  { name: "Savings Goals", path: "/savings", icon: Goal, ready: true },
  { name: "Analytics", path: "/analytics", icon: BarChart3, ready: true },
  { name: "Settings", path: "/settings", icon: Settings, ready: true },
];

function readStoredUser() {
  try {
    const raw =
      sessionStorage.getItem("tigomUser") ||
      localStorage.getItem("tigomUser") ||
      localStorage.getItem("profile");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function NavigationBar() {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(() => readStoredUser());
  const userId = currentUser?.id || currentUser?.user_id;
  const [totalBalance, setTotalBalance] = useState(null);

  const syncUserAndBalance = useCallback(async () => {
    const latestUser = readStoredUser();
    setCurrentUser(latestUser);

    const activeId = latestUser?.id || latestUser?.user_id;
    if (!activeId) {
      setTotalBalance(null);
      return;
    }

    try {
      const data = await api(`/api/dashboard/${activeId}`);
      setTotalBalance(Number(data.total_balance) || 0);
    } catch {
      setTotalBalance(null);
    }
  }, []);

  useEffect(() => {
    syncUserAndBalance();
    const unsubscribe = onDataChanged(syncUserAndBalance);
    window.addEventListener("storage", syncUserAndBalance);
    return () => {
      unsubscribe();
      window.removeEventListener("storage", syncUserAndBalance);
    };
  }, [syncUserAndBalance, userId]);

  const displayName =
    currentUser?.full_name ||
    currentUser?.fullname ||
    currentUser?.name ||
    "Guest";
  const displayEmail = currentUser?.email || "";
  const avatarUrl =
    currentUser?.avatar ||
    currentUser?.avatar_url ||
    loadSavedAvatar(currentUser) ||
    "";
  const initials = displayName.trim().charAt(0).toUpperCase() || "G";

  const handleLogout = () => {
    localStorage.removeItem("isLoggedIn");
    localStorage.removeItem("tigomUser");
    localStorage.removeItem("tigomToken");
    localStorage.removeItem("tigom_token");
    sessionStorage.removeItem("tigomUser");
    sessionStorage.removeItem("tigomToken");
    setCurrentUser(null);
    setTotalBalance(null);
    navigate("/login");
  };

  return (
    <aside className="w-[320px] shrink-0 sticky top-0 h-screen bg-white border-r flex flex-col">
      {/* Top Section */}
      <div className="flex-1 min-h-0 flex flex-col">
        {/* Logo */}
        <div className="p-6 flex items-center gap-4">
          <div className="w-12 h-12 bg-green-700 rounded-2xl flex items-center justify-center">
            <Wallet className="text-white" size={24} />
          </div>

          <h1 className="text-4xl font-bold text-gray-900">TIGOM</h1>
        </div>

        {/* Savings Card */}
        <div className="mx-5 mb-6 bg-gray-100 rounded-3xl p-5">
          <p className="uppercase text-xs tracking-[3px] text-gray-500">
            Total Balance
          </p>

          <h2 className="text-4xl font-bold mt-2 text-gray-900">
            {totalBalance === null
              ? "—"
              : `₱${totalBalance.toLocaleString("en-PH", { maximumFractionDigits: 2 })}`}
          </h2>
        </div>

        {/* Navigation */}
        <nav className="px-4 flex-1 min-h-0 overflow-y-auto">
          <ul className="space-y-1.5">
            {menuItems.map((item) => {
              const Icon = item.icon;

              if (!item.ready) {
                return (
                  <li key={`${item.name}-${item.path}`}>
                    <button
                      type="button"
                      disabled
                      title="Route not connected yet"
                      className="flex items-center justify-between w-full px-4 py-3 rounded-xl text-gray-400 cursor-not-allowed text-left text-[15px]"
                    >
                      <span className="flex items-center gap-3">
                        <Icon size={20} />
                        {item.name}
                      </span>
                      <span className="text-[11px] bg-gray-100 text-gray-500 px-2 py-0.5 rounded">
                        Soon
                      </span>
                    </button>
                  </li>
                );
              }

              return (
                <li key={`${item.name}-${item.path}`}>
                  <NavLink
                    to={item.path}
                    className={({ isActive }) =>
                      `flex items-center gap-3 w-full px-4 py-3 rounded-xl text-[15px] font-medium tracking-[-0.01em] transition ${
                        isActive
                          ? "bg-green-100 text-white font-semibold"
                          : "text-gray-800 hover:bg-green-50 hover:text-gray-950"
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon
                          size={20}
                          className={isActive ? "text-white shrink-0" : "text-green-800 shrink-0"}
                        />
                        <span className="truncate">{item.name}</span>
                      </>
                    )}
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      {/* Bottom User Section */}
      <div className="border-t p-6 shrink-0">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center font-bold text-green-700 shrink-0 overflow-hidden">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={displayName}
                className="w-full h-full object-cover"
              />
            ) : (
              initials
            )}
          </div>

          <div className="min-w-0">
            <h3 className="font-semibold text-base text-gray-900 truncate">
              {displayName}
            </h3>
            <p className="text-sm text-gray-600 truncate">{displayEmail}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="flex items-center gap-4 text-gray-800 hover:text-red-600 font-medium text-[15px] cursor-pointer"
        >
          <LogOut size={22} />
          Log Out
        </button>
      </div>
    </aside>
  );
}