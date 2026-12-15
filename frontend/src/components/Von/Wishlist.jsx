import React, { useEffect, useMemo, useState } from "react";
import { BellRing, Plus, Target, Trash2, X } from "lucide-react";
import { formatPeso } from "../Pauline/dashboardCalc";
import { getStoredUser, loadSettings } from "./settings";
import { uuidv4 } from "../../utils/uuid";

const API_BASE = "http://localhost:3001";
const WAIT_DAYS = 3; // cooling-off period before buying

const daysWaited = (addedAt) => {
  if (!addedAt) return WAIT_DAYS;
  const ts = new Date(addedAt).getTime();
  if (Number.isNaN(ts)) return WAIT_DAYS;
  return Math.max(0, Math.floor((Date.now() - ts) / 86400000));
};

const getLocalExtrasKey = (userId) => `tigom_wishlist_extras_${userId || "guest"}`;

const readLocalExtras = (userId) => {
  try {
    const raw = localStorage.getItem(getLocalExtrasKey(userId));
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

const writeLocalExtras = (userId, data) => {
  try {
    localStorage.setItem(getLocalExtrasKey(userId), JSON.stringify(data));
  } catch {
    // ignore storage quota errors
  }
};

export default function Wishlist() {
  const user = getStoredUser();
  const userId = user?.id || user?.user_id;

  const [items, setItems] = useState([]);
  const [extras, setExtras] = useState(() => readLocalExtras(userId));
  const [remindersOn, setRemindersOn] = useState(
    () => loadSettings().impulseReminders
  );
  const [error, setError] = useState("");

  // Modal / Form states
  const [showNewModal, setShowNewModal] = useState(false);
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [price, setPrice] = useState("");
  const [initialSaved, setInitialSaved] = useState("");

  // Add-savings modal state
  const [activeDepositItem, setActiveDepositItem] = useState(null);
  const [depositAmount, setDepositAmount] = useState("");

  // Click breathing animation state
  const [breathingKey, setBreathingKey] = useState(null);

  const triggerBreathe = (key) => {
    setBreathingKey(null);
    requestAnimationFrame(() => {
      setBreathingKey(key);
    });
  };

  const request = async (path, options) => {
    const res = await fetch(`${API_BASE}${path}`, options);
    if (!res.ok) throw new Error("Request failed");
    return res.json();
  };

  useEffect(() => {
    setExtras(readLocalExtras(userId));
    if (!userId) return;

    let cancelled = false;

    request(`/api/wishlist/${encodeURIComponent(userId)}`)
      .then((rows) => {
        if (!cancelled) {
          setItems(Array.isArray(rows) ? rows : []);
          setError("");
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError("Could not load your wishlist. Is the backend running?");
        }
      });

    request(`/api/settings/${encodeURIComponent(userId)}`)
      .then((s) => {
        if (!cancelled && typeof s?.impulseReminders === "boolean") {
          setRemindersOn(s.impulseReminders);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [userId]);

  const enrichedItems = useMemo(() => {
    return items.map((item) => {
      const target = Math.max(0, Number(item.price) || 0);
      const localMeta = extras[item.id] || {};
      const savedRaw =
        typeof item.saved === "number" ? item.saved : Number(localMeta.saved) || 0;
      const saved = Math.min(target, Math.max(0, savedRaw));
      const remaining = Math.max(0, target - saved);
      const percent = target > 0 ? Math.min(100, Math.round((saved / target) * 100)) : 0;
      const description = item.note || localMeta.note || "";

      return {
        ...item,
        target,
        saved,
        remaining,
        percent,
        description,
        isCompleted: target > 0 && saved >= target,
      };
    });
  }, [items, extras]);

  const summary = useMemo(() => {
    const totalTarget = enrichedItems.reduce((sum, i) => sum + i.target, 0);
    const totalSaved = enrichedItems.reduce((sum, i) => sum + i.saved, 0);
    const completedCount = enrichedItems.filter((i) => i.isCompleted).length;
    const overallPct =
      totalTarget > 0 ? Math.min(100, Math.round((totalSaved / totalTarget) * 100)) : 0;

    return {
      totalTarget,
      totalSaved,
      completedCount,
      goalCount: enrichedItems.length,
      overallPct,
    };
  }, [enrichedItems]);

  const waiting = enrichedItems.filter((i) => daysWaited(i.addedAt) < WAIT_DAYS);

  const handleAddGoal = async (e) => {
    e.preventDefault();
    const numericPrice = Number(price);
    const numericInitial = Math.max(0, Number(initialSaved) || 0);
    if (!name.trim() || !(numericPrice > 0) || !userId) return;

    try {
      const clientUuid = uuidv4();
      const created = await request(`/api/wishlist/${encodeURIComponent(userId)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          uuid: clientUuid,
          name: name.trim(),
          price: numericPrice,
          note: note.trim(),
          saved: Math.min(numericPrice, numericInitial),
        }),
      });

      const createdWithUuid = {
        ...created,
        uuid: created?.uuid || clientUuid,
      };

      const nextExtras = {
        ...extras,
        [createdWithUuid.id]: {
          note: note.trim(),
          saved: Math.min(numericPrice, numericInitial),
        },
      };
      setExtras(nextExtras);
      writeLocalExtras(userId, nextExtras);

      setItems((prev) => [createdWithUuid, ...prev]);
      setName("");
      setNote("");
      setPrice("");
      setInitialSaved("");
      setShowNewModal(false);
      setError("");
      triggerBreathe("summary-banner");
    } catch {
      setError("Could not add the goal. Is the backend running?");
    }
  };

  const handleSaveDeposit = (e) => {
    e.preventDefault();
    if (!activeDepositItem) return;
    const addVal = Number(depositAmount);
    if (!(addVal > 0)) return;

    const currentSaved = activeDepositItem.saved || 0;
    const updatedSaved = Math.min(activeDepositItem.target, currentSaved + addVal);

    const nextExtras = {
      ...extras,
      [activeDepositItem.id]: {
        ...(extras[activeDepositItem.id] || {}),
        note: activeDepositItem.description,
        saved: updatedSaved,
      },
    };
    setExtras(nextExtras);
    writeLocalExtras(userId, nextExtras);

    setItems((prev) =>
      prev.map((it) =>
        it.id === activeDepositItem.id ? { ...it, saved: updatedSaved } : it
      )
    );
    triggerBreathe(`goal-card-${activeDepositItem.id}`);
    setActiveDepositItem(null);
    setDepositAmount("");
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete "${item.name}" from your savings goals?`)) return;
    try {
      await request(
        `/api/wishlist/${encodeURIComponent(userId)}/${encodeURIComponent(item.id)}`,
        { method: "DELETE" }
      );
      setItems((prev) => prev.filter((i) => i.id !== item.id));
      const nextExtras = { ...extras };
      delete nextExtras[item.id];
      setExtras(nextExtras);
      writeLocalExtras(userId, nextExtras);
      setError("");
    } catch {
      setError("Could not delete the item. Is the backend running?");
    }
  };

  return (
    <main className="min-h-screen bg-[#f8faf9] p-6 sm:p-10 text-gray-900">
      {/* Top Header matching Screenshot 1 */}
      <div className="flex flex-wrap items-start justify-between gap-4 mb-7">
        <div>
          <p className="uppercase tracking-[3px] text-green-700 font-semibold text-xs">
            Savings Goals
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mt-1 tracking-tight">
            Wishlist &amp; savings goals
          </h1>
          <p className="text-gray-500 mt-1.5 text-sm">
            Want to buy something? Set aside money little by little and track your progress each month.
          </p>
        </div>

        <button
          type="button"
          disabled={!userId}
          onClick={() => {
            triggerBreathe("btn-new-goal");
            setShowNewModal(true);
          }}
          className={`inline-flex items-center gap-2 rounded-xl bg-[#15803d] hover:bg-[#166534] text-white text-sm font-semibold px-4 py-2.5 shadow-sm transition disabled:opacity-50 cursor-pointer ${
            breathingKey === "btn-new-goal" ? "tigom-click-breathe" : ""
          }`}
        >
          <Plus size={16} />
          <span>New goal</span>
        </button>
      </div>

      {(!userId || error) && (
        <div
          role="alert"
          className="mb-6 rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700"
        >
          {userId ? error : "Log in to manage your wishlist and savings goals."}
        </div>
      )}

      {remindersOn && waiting.length > 0 && (
        <div
          role="status"
          className="mb-6 flex items-start gap-3 rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-800"
        >
          <BellRing size={19} className="shrink-0 mt-0.5" />
          <p>
            Impulse purchase reminder: {waiting.length}{" "}
            {waiting.length === 1 ? "goal is" : "goals are"} still in the{" "}
            {WAIT_DAYS}-day cooling-off period. Take a moment to decide if you truly need it.
          </p>
        </div>
      )}

      {/* Dark Emerald Total Saved Banner matching Screenshot 1 */}
      <section
        onClick={() => triggerBreathe("summary-banner")}
        className={`rounded-3xl bg-gradient-to-r from-[#064e3b] via-[#0b5c3f] to-[#116944] text-white p-6 sm:p-8 shadow-sm mb-7 cursor-pointer ${
          breathingKey === "summary-banner" ? "tigom-click-breathe" : ""
        }`}
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="uppercase tracking-[2px] text-[11px] font-semibold text-emerald-200">
              Total Saved
            </p>
            <p className="text-3xl sm:text-4xl font-bold mt-1">
              {formatPeso(summary.totalSaved)}
            </p>
            <p className="text-xs sm:text-sm text-emerald-100/90 mt-1">
              of {formatPeso(summary.totalTarget)} target across {summary.goalCount}{" "}
              {summary.goalCount === 1 ? "goal" : "goals"}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white">
              {summary.completedCount} completed
            </span>
            <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white">
              {summary.overallPct}% overall
            </span>
          </div>
        </div>

        <div className="h-2 w-full rounded-full bg-white/20 mt-5 overflow-hidden">
          <div
            className="h-full rounded-full bg-white transition-all duration-500"
            style={{ width: `${summary.overallPct}%` }}
          />
        </div>
      </section>

      {/* 3-Column Goal Cards Grid matching Screenshot 1 */}
      {enrichedItems.length === 0 ? (
        <div className="bg-white rounded-3xl border border-gray-200/90 p-10 text-center">
          <p className="text-gray-600 font-medium">
            Your wishlist is empty. Click &ldquo;+ New goal&rdquo; to add something you&apos;re saving up for.
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
          {enrichedItems.map((item) => {
            const left = WAIT_DAYS - daysWaited(item.addedAt);
            const cardKey = `goal-card-${item.id}`;

            return (
              <article
                key={item.uuid ?? item.id}
                onClick={() => triggerBreathe(cardKey)}
                className={`bg-white rounded-3xl border border-gray-200/90 shadow-sm p-6 flex flex-col justify-between cursor-pointer ${
                  breathingKey === cardKey ? "tigom-click-breathe" : ""
                }`}
              >
                <div>
                  {/* Card Header: Icon + Title + Subtitle + Delete */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                        <Target size={18} />
                      </div>
                      <div className="min-w-0">
                        <h2 className="font-bold text-gray-900 text-base truncate">
                          {item.name}
                        </h2>
                        <p className="text-xs text-gray-500 mt-0.5 line-clamp-1">
                          {item.description ||
                            (remindersOn && left > 0
                              ? `${left} ${left === 1 ? "day" : "days"} left in cooling-off period`
                              : "Personal savings target")}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(item);
                      }}
                      aria-label={`Delete ${item.name}`}
                      className="p-1.5 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-600 transition cursor-pointer shrink-0"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>

                  {/* Saved vs Target Row */}
                  <div className="flex items-baseline justify-between gap-2 mt-6">
                    <span className="text-xl font-bold text-gray-900">
                      {formatPeso(item.saved)}
                    </span>
                    <span className="text-xs text-gray-400 font-medium">
                      of {formatPeso(item.target)}
                    </span>
                  </div>

                  {/* Progress Bar */}
                  <div className="h-1.5 w-full rounded-full bg-gray-100 mt-2.5 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                      style={{ width: `${item.percent}%` }}
                    />
                  </div>

                  {/* Remaining & Percentage */}
                  <div className="flex items-center justify-between text-xs mt-2">
                    <span className="text-gray-500">
                      {item.isCompleted
                        ? "Goal reached!"
                        : `${formatPeso(item.remaining)} left to save`}
                    </span>
                    <span className="font-bold text-gray-800">{item.percent}%</span>
                  </div>
                </div>

                {/* + Add savings button */}
                <button
                  type="button"
                  disabled={item.isCompleted}
                  onClick={(e) => {
                    e.stopPropagation();
                    triggerBreathe(cardKey);
                    setActiveDepositItem(item);
                    setDepositAmount("");
                  }}
                  className="mt-5 w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#15803d] hover:bg-[#166534] disabled:bg-emerald-100 disabled:text-emerald-800 text-white text-xs font-semibold py-2.5 transition cursor-pointer"
                >
                  <Plus size={15} />
                  <span>{item.isCompleted ? "Completed" : "Add savings"}</span>
                </button>
              </article>
            );
          })}
        </div>
      )}

      {/* New Goal Modal */}
      {showNewModal && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => setShowNewModal(false)}
        >
          <form
            onSubmit={handleAddGoal}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-3xl border border-gray-200 p-6 sm:p-7 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900">New savings goal</h2>
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 text-gray-600"
              >
                <X size={18} />
              </button>
            </div>

            <label className="block text-xs font-semibold text-gray-700">
              Goal / Item name
              <input
                type="text"
                required
                placeholder="e.g., Running Shoes"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1.5 border border-gray-200 px-3 py-2.5 rounded-xl w-full text-sm text-gray-900 focus:outline-none focus:border-green-700"
              />
            </label>

            <label className="block text-xs font-semibold text-gray-700">
              Short note (optional)
              <input
                type="text"
                placeholder="e.g., For morning jogging and PE"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="mt-1.5 border border-gray-200 px-3 py-2.5 rounded-xl w-full text-sm text-gray-900 focus:outline-none focus:border-green-700"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs font-semibold text-gray-700">
                Target price (₱)
                <input
                  type="number"
                  required
                  min="0.01"
                  step="0.01"
                  placeholder="4500"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="mt-1.5 border border-gray-200 px-3 py-2.5 rounded-xl w-full text-sm text-gray-900 focus:outline-none focus:border-green-700"
                />
              </label>

              <label className="block text-xs font-semibold text-gray-700">
                Starting savings (₱)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0"
                  value={initialSaved}
                  onChange={(e) => setInitialSaved(e.target.value)}
                  className="mt-1.5 border border-gray-200 px-3 py-2.5 rounded-xl w-full text-sm text-gray-900 focus:outline-none focus:border-green-700"
                />
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="px-4 py-2.5 rounded-xl border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#15803d] hover:bg-[#166534] text-white text-xs font-semibold"
              >
                Save Goal
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Savings Modal */}
      {activeDepositItem && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => setActiveDepositItem(null)}
        >
          <form
            onSubmit={handleSaveDeposit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-white rounded-3xl border border-gray-200 p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900">
                Add savings to {activeDepositItem.name}
              </h2>
              <button
                type="button"
                onClick={() => setActiveDepositItem(null)}
                className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 text-gray-600"
              >
                <X size={18} />
              </button>
            </div>

            <p className="text-xs text-gray-500">
              Remaining needed:{" "}
              <span className="font-semibold text-gray-800">
                {formatPeso(activeDepositItem.remaining)}
              </span>
            </p>

            <label className="block text-xs font-semibold text-gray-700">
              Amount to add (₱)
              <input
                type="number"
                required
                min="0.01"
                step="0.01"
                max={activeDepositItem.remaining}
                placeholder="500"
                value={depositAmount}
                onChange={(e) => setDepositAmount(e.target.value)}
                className="mt-1.5 border border-gray-200 px-3 py-2.5 rounded-xl w-full text-sm text-gray-900 focus:outline-none focus:border-green-700"
              />
            </label>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setActiveDepositItem(null)}
                className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#15803d] hover:bg-[#166534] text-white text-xs font-semibold"
              >
                Add Savings
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}