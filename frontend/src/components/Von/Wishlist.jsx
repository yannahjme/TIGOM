import React, { useEffect, useMemo, useState } from "react";
import {
  BellRing,
  CheckCircle2,
  Clock,
  Lock,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import { formatPeso } from "../Pauline/dashboardCalc";
import { getStoredUser, loadSettings } from "./settings";
import { api, notifyDataChanged } from "../../lib/api";

const WAIT_DAYS = 3;
const DAY_MS = 86400000;
const WAIT_MS = WAIT_DAYS * DAY_MS;
const LEDGER_TTL_MS = 30 * DAY_MS;

const DAY_ALERTS = [
  { label: "Day 1", tone: "info", message: "Your 3-day waiting period has started." },
  { label: "Day 2", tone: "warn", message: "Take time to reconsider this purchase." },
  { label: "Day 3", tone: "warn", message: "Your cooling-off period is almost complete." },
];
const DONE_ALERT = {
  label: "After 3 days",
  tone: "done",
  message: "Your waiting period is over. Review your purchase decision.",
};

const getAlert = (elapsedMs) =>
  elapsedMs >= WAIT_MS ? DONE_ALERT : DAY_ALERTS[Math.floor(elapsedMs / DAY_MS)];

const toTs = (value) => {
  const ts = value ? new Date(value).getTime() : NaN;
  return Number.isNaN(ts) ? null : ts;
};

const normalizeName = (name) => String(name || "").trim().toLowerCase();

const formatRemaining = (ms) => {
  const total = Math.max(1, Math.ceil(ms / 60000));
  const d = Math.floor(total / 1440);
  const h = Math.floor((total % 1440) / 60);
  const m = total % 60;
  if (d > 0) return `${d}d ${h}h left`;
  return h > 0 ? `${h}h ${m}m left` : `${m}m left`;
};

const formatDate = (ts) =>
  ts
    ? new Date(ts).toLocaleDateString("en-PH", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : "—";

const extrasKey = (userId) => `tigom_wishlist_extras_${userId || "guest"}`;
const ledgerKey = (userId) => `tigom_wishlist_cooldowns_${userId || "guest"}`;

const readJson = (key) => {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || "{}");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
};

const writeJson = (key, data) => {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {

  }
};

const INPUT_CLASS =
  "mt-1.5 border border-gray-200 px-3 py-2.5 rounded-xl w-full text-sm text-gray-900 focus:outline-none focus:border-green-700";
const GREEN_BTN = "bg-[#15803d] hover:bg-[#166534] text-white font-semibold transition cursor-pointer";
const SECTION_TITLE = "text-sm font-bold text-gray-900 mb-3 flex items-center gap-2";

const ALERT_TONES = {
  info: "bg-sky-50 border-sky-200 text-sky-800",
  warn: "bg-amber-50 border-amber-200 text-amber-800",
  done: "bg-emerald-50 border-emerald-200 text-emerald-800",
};

function TrashButton({ label, onClick }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className="p-1.5 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-600 transition cursor-pointer shrink-0"
    >
      <Trash2 size={16} />
    </button>
  );
}

function Field({ label, children }) {
  return (
    <label className="block text-xs font-semibold text-gray-700">
      {label}
      {children}
    </label>
  );
}

export default function Wishlist() {
  const user = getStoredUser();
  const userId = user?.id || user?.user_id;
  const base = `/api/wishlist/${encodeURIComponent(userId)}`;

  const [items, setItems] = useState([]);
  const [extras, setExtras] = useState(() => readJson(extrasKey(userId)));
  const [ledger, setLedger] = useState(() => readJson(ledgerKey(userId)));
  const [remindersOn, setRemindersOn] = useState(() => loadSettings().impulseReminders);
  const [error, setError] = useState("");
  const [now, setNow] = useState(() => Date.now());

  const [showNewModal, setShowNewModal] = useState(false);
  const [form, setForm] = useState({ name: "", note: "", price: "" });
  const setField = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const [breathingKey, setBreathingKey] = useState(null);
  const triggerBreathe = (key) => {
    setBreathingKey(null);
    requestAnimationFrame(() => setBreathingKey(key));
  };

  const saveExtras = (next) => {
    setExtras(next);
    writeJson(extrasKey(userId), next);
  };
  const saveLedger = (next) => {
    setLedger(next);
    writeJson(ledgerKey(userId), next);
  };

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    setExtras(readJson(extrasKey(userId)));
    setLedger(readJson(ledgerKey(userId)));
    if (!userId) {
      setItems([]);
      return undefined;
    }

    let cancelled = false;

    api(base)
      .then((rows) => {
        if (cancelled) return;
        setItems(Array.isArray(rows) ? rows : []);
        setError("");
      })
      .catch((err) => !cancelled && setError(err.message));

    api(`/api/settings/${encodeURIComponent(userId)}`)
      .then((s) => {
        if (!cancelled && typeof s?.impulseReminders === "boolean") {
          setRemindersOn(s.impulseReminders);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [userId, base]);

  const enrichedItems = useMemo(
    () =>
      items.map((item) => {
        const meta = extras[item.id] || {};

        const starts = [
          toTs(item.addedAt),
          toTs(meta.startedAt),
          toTs(ledger[normalizeName(item.name)]),
        ].filter((t) => t !== null);
        const startedAt = starts.length ? Math.min(...starts) : null;

        const elapsedMs = startedAt === null ? WAIT_MS : Math.max(0, now - startedAt);
        const remainingMs = Math.max(0, WAIT_MS - elapsedMs);
        const purchasedAt = toTs(meta.purchasedAt);

        return {
          ...item,
          priceValue: Math.max(0, Number(item.price) || 0),
          description: meta.note || item.note || "",
          startedAt,
          remainingMs,
          inCooldown: remainingMs > 0,
          progress: Math.min(100, Math.round((elapsedMs / WAIT_MS) * 100)),
          readyAt: startedAt === null ? null : startedAt + WAIT_MS,
          purchasedAt,
          isPurchased: purchasedAt !== null,
          alert: getAlert(elapsedMs),
        };
      }),
    [items, extras, ledger, now]
  );

  const watchlist = enrichedItems.filter((i) => !i.isPurchased);
  const purchased = enrichedItems.filter((i) => i.isPurchased);
  const waiting = watchlist.filter((i) => i.inCooldown);
  const sum = (list) => list.reduce((total, i) => total + i.priceValue, 0);

  const pills = [
    `${waiting.length} waiting`,
    `${watchlist.length - waiting.length} ready to decide`,
    `${purchased.length} purchased (${formatPeso(sum(purchased))})`,
  ];

  const handleAddItem = async (e) => {
    e.preventDefault();
    const name = form.name.trim();
    const note = form.note.trim();
    const price = Number(form.price);
    if (!name || !(price > 0) || !userId) return;

    try {
      const created = await api(base, { method: "POST", body: { name, price, note } });

      const key = normalizeName(name);
      const priorTs = toTs(ledger[key]);
      const inherited =
        priorTs !== null && Date.now() - priorTs < LEDGER_TTL_MS ? ledger[key] : null;
      const startedAt = inherited || created.addedAt || new Date().toISOString();

      saveLedger({ ...ledger, [key]: startedAt });
      saveExtras({ ...extras, [created.id]: { note, startedAt } });

      setItems((prev) => [created, ...prev]);
      setForm({ name: "", note: "", price: "" });
      setShowNewModal(false);
      setError("");
      setNow(Date.now());
      triggerBreathe("summary-banner");
      notifyDataChanged();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (item) => {
    const where = item.isPurchased ? "your purchase history" : "your watchlist";
    if (!window.confirm(`Remove "${item.name}" from ${where}?`)) return;

    try {
      await api(`${base}/${encodeURIComponent(item.id)}`, { method: "DELETE" });
      setItems((prev) => prev.filter((i) => i.id !== item.id));
      const { [item.id]: _removed, ...rest } = extras;
      saveExtras(rest);
      // The ledger entry is kept on purpose: re-adding won't reset the wait.
      setError("");
      notifyDataChanged();
    } catch (err) {
      setError(err.message);
    }
  };

  const handlePurchase = (item) => {
    if (item.inCooldown) return;
    if (!window.confirm(`Mark "${item.name}" as purchased?`)) return;

    saveExtras({
      ...extras,
      [item.id]: {
        ...(extras[item.id] || {}),
        note: item.description,
        purchasedAt: new Date().toISOString(),
      },
    });

    const { [normalizeName(item.name)]: _done, ...restLedger } = ledger;
    saveLedger(restLedger);

    triggerBreathe(`goal-card-${item.id}`);
    notifyDataChanged();
  };

  return (

  <main className="min-h-screen bg-[#f8faf9] p-6 sm:p-10 text-gray-900">
    <div className="flex flex-wrap justify-between items-start gap-4 mb-7">
      <div>
        <p className="uppercase tracking-[3px] text-green-700 font-semibold text-xs">
          Purchase Watchlist
        </p>
        <h1 className="text-3xl sm:text-4xl font-bold mt-1 tracking-tight">
          Wishlist &amp; cooling-off period
        </h1>
        <p className="text-gray-500 mt-1.5 text-sm">
          Wait {WAIT_DAYS} days before buying something you want, so you have time to decide
          whether you really need it.
        </p>
      </div>

      <button
        type="button"
        disabled={!userId}
        onClick={() => {
          triggerBreathe("btn-new-goal");
          setShowNewModal(true);
        }}
        className={`inline-flex items-center gap-2 rounded-xl ${GREEN_BTN} text-sm px-4 py-2.5 shadow-sm disabled:opacity-50 ${
          breathingKey === "btn-new-goal" ? "tigom-click-breathe" : ""
        }`}
      >
        <Plus size={16} />
        Add wishlist item
      </button>
    </div>

    {(!userId || error) && (
      <div role="alert" className="mb-6 rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
        {userId ? error : "Log in to manage your wishlist and purchase watchlist."}
      </div>
    )}

    {remindersOn && waiting.length > 0 && (
      <div role="status" className="mb-6 flex gap-3 rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-800">
        <BellRing size={19} className="shrink-0 mt-0.5" />
        <p>
          Impulse purchase reminder: {waiting.length}{" "}
          {waiting.length === 1 ? "item is" : "items are"} still in the {WAIT_DAYS}-day
          cooling-off period. Take a moment to decide if you truly need it.
        </p>
      </div>
    )}

    <section
      onClick={() => triggerBreathe("summary-banner")}
      className={`rounded-3xl bg-gradient-to-r from-[#064e3b] via-[#0b5c3f] to-[#116944] text-white p-6 sm:p-8 shadow-sm mb-7 cursor-pointer ${
        breathingKey === "summary-banner" ? "tigom-click-breathe" : ""
      }`}
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="uppercase tracking-[2px] text-[11px] font-semibold text-emerald-200">
            On your watchlist
          </p>
          <p className="text-3xl sm:text-4xl font-bold mt-1">
            {formatPeso(sum(watchlist))}
          </p>
          <p className="text-xs sm:text-sm text-emerald-100/90 mt-1">
            across {watchlist.length} {watchlist.length === 1 ? "item" : "items"} you
            haven&apos;t bought yet
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {pills.map((pill) => (
            <span key={pill} className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
              {pill}
            </span>
          ))}
        </div>
      </div>
    </section>

    <section className="mb-8">
      <h2 className={SECTION_TITLE}>
        <BellRing size={16} className="text-green-700" />
        Purchase alerts
      </h2>

      {watchlist.length === 0 ? (
        <p className="text-sm text-gray-500 bg-white rounded-2xl border border-gray-200/90 px-4 py-3">
          No alerts yet. Alerts appear here once you add an item to your watchlist.
        </p>
      ) : (
        <ul className="space-y-2.5">
          {watchlist.map((item) => (
            <li key={`alert-${item.uuid ?? item.id}`} className={`flex gap-3 rounded-2xl border px-4 py-3 text-sm ${ALERT_TONES[item.alert.tone]}`}>
              <span className="shrink-0 rounded-full bg-white/70 px-2.5 py-0.5 text-[11px] font-bold uppercase">
                {item.alert.label}
              </span>
              <p>
                <strong>{item.name}:</strong> {item.alert.message}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>

    <section className="mb-8">
      <h2 className={SECTION_TITLE}>
        <Clock size={16} className="text-green-700" />
        Watchlist
      </h2>

      {watchlist.length === 0 ? (
        <div className="bg-white rounded-3xl border border-gray-200/90 p-10 text-center">
          <p className="text-gray-600 font-medium">
            Your watchlist is empty. Click &ldquo;Add wishlist item&rdquo; to start your{" "}
            {WAIT_DAYS}-day wait on something you want.
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
          {watchlist.map((item) => {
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
                  <div className="flex justify-between gap-3">
                    <div className="flex gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                        <ShoppingBag size={18} />
                      </div>

                      <div className="min-w-0">
                        <h3 className="font-bold text-gray-900 truncate">{item.name}</h3>
                        <p className="text-xs text-gray-500 mt-0.5 line-clamp-1">
                          {item.description || "No note added"}
                        </p>
                      </div>
                    </div>

                    <TrashButton
                      label={`Remove ${item.name}`}
                      onClick={() => handleDelete(item)}
                    />
                  </div>

                  <div className="flex justify-between items-baseline gap-2 mt-6">
                    <span className="text-xl font-bold">
                      {formatPeso(item.priceValue)}
                    </span>
                    <span className="text-xs text-gray-400 font-medium">
                      Added {formatDate(item.startedAt)}
                    </span>
                  </div>

                  <div className="h-1.5 w-full rounded-full bg-gray-100 mt-3 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        item.inCooldown ? "bg-amber-400" : "bg-emerald-500"
                      }`}
                      style={{ width: `${item.progress}%` }}
                    />
                  </div>

                  <div className="flex justify-between text-xs mt-2">
                    <span className={`flex items-center gap-1 font-semibold ${
                      item.inCooldown ? "text-amber-700" : "text-emerald-700"
                    }`}>
                      {item.inCooldown ? <Lock size={12} /> : <CheckCircle2 size={12} />}
                      {item.inCooldown
                        ? `Cooling off · ${formatRemaining(item.remainingMs)}`
                        : "Cooling-off complete"}
                    </span>

                    <span className="text-gray-500">
                      {item.inCooldown
                        ? `Ready ${formatDate(item.readyAt)}`
                        : "Buy it or remove it"}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={item.inCooldown}
                  title={item.inCooldown
                    ? `Locked for ${WAIT_DAYS} days: ${formatRemaining(item.remainingMs)}`
                    : "Mark this item as purchased"}
                  onClick={(e) => {
                    e.stopPropagation();
                    handlePurchase(item);
                  }}
                  className={`mt-5 w-full inline-flex justify-center items-center gap-1.5 rounded-xl ${GREEN_BTN} text-xs py-2.5 disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed`}
                >
                  {item.inCooldown ? <Lock size={14} /> : <CheckCircle2 size={14} />}
                  {item.inCooldown ? "Locked" : "Mark purchased"}
                </button>
              </article>
            );
          })}
        </div>
      )}
    </section>

    {purchased.length > 0 && (
      <section>
        <h2 className={SECTION_TITLE}>
          <CheckCircle2 size={16} className="text-green-700" />
          Purchased
        </h2>

        <ul className="bg-white rounded-3xl border border-gray-200/90 divide-y divide-gray-100">
          {purchased.map((item) => (
            <li key={`bought-${item.uuid ?? item.id}`} className="flex justify-between items-center gap-3 px-5 py-3.5 text-sm">
              <div className="min-w-0">
                <p className="font-semibold truncate">{item.name}</p>
                <p className="text-xs text-gray-500">
                  Bought {formatDate(item.purchasedAt)}
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <strong>{formatPeso(item.priceValue)}</strong>
                <TrashButton
                  label={`Remove ${item.name} from history`}
                  onClick={() => handleDelete(item)}
                />
              </div>
            </li>
          ))}
        </ul>
      </section>
    )}

    {showNewModal && (
      <div
        className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[1px] flex items-center justify-center p-4"
        onClick={() => setShowNewModal(false)}
      >
        <form
          onSubmit={handleAddItem}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-md bg-white rounded-3xl border border-gray-200 p-6 sm:p-7 shadow-xl space-y-4"
        >
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-bold">Add to wishlist</h2>
            <button type="button" onClick={() => setShowNewModal(false)}>
              <X size={18} />
            </button>
          </div>

          <p className="text-xs rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-amber-800">
            A {WAIT_DAYS}-day cooling-off period starts as soon as you save. You can remove the
            item anytime, but it can&apos;t be marked as purchased until the wait is over.
          </p>

          <Field label="Item name">
            <input required type="text" placeholder="Item name" value={form.name}
              onChange={setField("name")} className={INPUT_CLASS} />
          </Field>

          <Field label="Short note (optional)">
            <input type="text" placeholder="Why do you want it?" value={form.note}
              onChange={setField("note")} className={INPUT_CLASS} />
          </Field>

          <Field label="Price (₱)">
            <input required type="number" min="0.01" step="0.01" placeholder="0"
              value={form.price} onChange={setField("price")} className={INPUT_CLASS} />
          </Field>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setShowNewModal(false)}
              className="px-4 py-2.5 rounded-xl border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50">
              Cancel
            </button>
            <button type="submit" className={`px-5 py-2.5 rounded-xl ${GREEN_BTN} text-xs`}>
              Add &amp; start waiting
            </button>
          </div>
        </form>
      </div>
    )}
  </main>
)};
