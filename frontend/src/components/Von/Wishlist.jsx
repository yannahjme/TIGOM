import React, { useEffect, useMemo, useState } from "react";
import { formatPeso, isInPeriod } from "../../Pauline/dashboardCalc";
import { getStoredUser, loadSettings } from "../settings";
import { onDataChanged } from "../../../lib/api";
import { groupByCategory, sumAmounts } from "./weeklyMonthlyReports";

const API_BASE = "http://localhost:3001";

const SLICE_COLORS = [
  "#c26d12",
  "#15803d",
  "#0f766e",
  "#b45309",
  "#4d7c0f",
];

const toLocalDate = (value) => {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  const str = String(value).trim();
  const parsed = new Date(str.length === 10 ? `${str}T00:00:00` : str);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

function buildDonutBackground(categories) {
  if (!categories.length) {
    return "conic-gradient(#e5e7eb 0deg 360deg)";
  }

  let deg = 0;
  const parts = categories.map((cat, idx) => {
    const pct = Math.max(0, Number(cat.percent) || 0);
    const sweep = (pct / 100) * 360;
    const start = deg;
    const end = idx === categories.length - 1 ? 360 : Math.min(360, start + sweep);
    deg = end;
    const color = SLICE_COLORS[idx % SLICE_COLORS.length];
    return `${color} ${start.toFixed(1)}deg ${end.toFixed(1)}deg`;
  });

  return `conic-gradient(${parts.join(", ")})`;
}

export default function Analytics() {
  const user = getStoredUser();
  const userId = user?.id || user?.user_id;

  const [expenses, setExpenses] = useState([]);
  const [source, setSource] = useState(() => (userId ? "loading" : "logged-out"));
  const [breathingKey, setBreathingKey] = useState(null);

  const triggerBreathe = (key) => {
    setBreathingKey(null);
    requestAnimationFrame(() => {
      setBreathingKey(key);
    });
  };

  useEffect(() => {
    let cancelled = false;

    if (!userId) {
      return;
    }

    const load = () =>
      fetch(`${API_BASE}/api/reports/${encodeURIComponent(userId)}`)
        .then((res) => (res.ok ? res.json() : Promise.reject(new Error("Fetch failed"))))
        .then((rows) => {
          if (cancelled) return;
          setExpenses(Array.isArray(rows) ? rows : []);
          setSource("server");
        })

        .catch(() => {
          if (cancelled) return;
          setExpenses([]);
          setSource("error");
        });

    load();
    const stop = typeof onDataChanged === "function" ? onDataChanged(load) : () => {};

    return () => {
      cancelled = true;
      if (typeof stop === "function") stop();
    };
  }, [userId]);

  const metrics = useMemo(() => {
    const now = new Date();
    const valid = (expenses || []).filter((e) => toLocalDate(e?.date) !== null);

    const thisMonthList = valid.filter((e) => isInPeriod(e.date, "monthly"));
    const thisMonthTotal = sumAmounts(thisMonthList);
    const categories = groupByCategory(thisMonthList);
    const topCategory = categories[0]?.name || "None yet";

    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const sevenDaysAgo = new Date(startOfToday);
    sevenDaysAgo.setDate(startOfToday.getDate() - 6);

    const fourteenDaysAgo = new Date(startOfToday);
    fourteenDaysAgo.setDate(startOfToday.getDate() - 13);

    const currentWeekList = valid.filter((e) => {
      const d = toLocalDate(e.date);
      return d && d >= sevenDaysAgo && d <= now;
    });

    const previousWeekList = valid.filter((e) => {
      const d = toLocalDate(e.date);
      return d && d >= fourteenDaysAgo && d < sevenDaysAgo;
    });

    const currentWeekTotal = sumAmounts(currentWeekList);
    const previousWeekTotal = sumAmounts(previousWeekList);

    const impulseCount = currentWeekList.filter((e) => {
      const text = `${e?.category || ""} ${e?.note || ""} ${e?.title || ""}`.toLowerCase();
      return (
        text.includes("luho") ||
        text.includes("budol") ||
        text.includes("impulse") ||
        text.includes("want")
      );
    }).length;

    let streakDays = 0;
    for (let offset = 0; offset < 30; offset += 1) {
      const checkDay = new Date(startOfToday);
      checkDay.setDate(startOfToday.getDate() - offset);
      const dayHasImpulse = valid.some((e) => {
        const d = toLocalDate(e.date);
        if (!d || d.toDateString() !== checkDay.toDateString()) return false;
        const text = `${e?.category || ""} ${e?.note || ""} ${e?.title || ""}`.toLowerCase();
        return (
          text.includes("luho") ||
          text.includes("budol") ||
          text.includes("impulse") ||
          text.includes("want")
        );
      });
      if (dayHasImpulse) break;
      streakDays += 1;
    }

    // Budget comes from what the user saved in Settings (weekly limits are shown as a month)
    const { budgetPeriod, budgetLimit } = loadSettings();
    const limit = Number(budgetLimit) || 0;
    const monthlyBudget = Math.max(budgetPeriod === "weekly" ? limit * 4 : limit, 1);
    const remainingBudget = monthlyBudget - thisMonthTotal;
    const budgetPct = Math.min(100, Math.max(0, (thisMonthTotal / monthlyBudget) * 100));

    return {
      thisMonthTotal,
      categories,
      topCategory,
      currentWeekTotal,
      previousWeekTotal,
      impulseCount,
      streakDays,
      monthlyBudget,
      remainingBudget,
      budgetPct,
      donutBackground: buildDonutBackground(categories),
    };
  }, [expenses]);

  return (
    <main className="min-h-screen bg-[#f8faf9] p-6 sm:p-10 text-gray-900">
      {/* Top Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 mb-8">
        <div>
          <p className="uppercase tracking-[3px] text-green-700 font-semibold text-xs">
            Insights
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mt-1 tracking-tight">
            Weekly report &amp; savings tips
          </h1>
          <p className="text-gray-500 mt-1.5 text-sm">
            See where your biggest expenses go this month and track your impulse-free streak.
          </p>
        </div>

        {/* Auto-generated badge removed */}
      </div>

      {source === "error" && (
        <div
          role="alert"
          className="mb-6 rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700"
        >
          Could not load your expenses. Make sure the backend is running.
        </div>
      )}

      {source === "logged-out" && (
        <div className="mb-6 rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-800">
          Log in to see your own expenses.
        </div>
      )}

      {source === "loading" ? (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 h-96 rounded-3xl bg-white border border-gray-200 animate-pulse" />
          <div className="lg:col-span-5 h-96 rounded-3xl bg-white border border-gray-200 animate-pulse" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Row 1: Category Breakdown Donut (left) + No-spend Challenge & Impulse Alert (right) */}
          <div className="grid lg:grid-cols-12 gap-6 items-stretch">
            <section
              onClick={() => triggerBreathe("card-spending-breakdown")}
              className={`lg:col-span-7 bg-white rounded-3xl border border-gray-200/90 shadow-sm p-6 sm:p-7 flex flex-col justify-between cursor-pointer ${
                breathingKey === "card-spending-breakdown" ? "tigom-click-breathe" : ""
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-4 mb-6">
                  <div>
                    <h2 className="text-lg font-bold text-gray-900">
                      Where your money goes
                    </h2>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Spending this month by category
                    </p>
                  </div>
                  <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-700 shrink-0">
                    {formatPeso(metrics.thisMonthTotal)} total
                  </span>
                </div>

                {metrics.categories.length === 0 ? (
                  <p className="text-sm text-gray-500 py-10">
                    No expenses recorded this month yet.
                  </p>
                ) : (
                  <div className="flex flex-col sm:flex-row items-center gap-7">
                    <div
                      className="relative w-40 h-40 rounded-full shrink-0 flex items-center justify-center"
                      style={{ background: metrics.donutBackground }}
                    >
                      <div className="w-24 h-24 rounded-full bg-white flex flex-col items-center justify-center text-center px-2">
                        <span className="text-[9px] font-bold uppercase tracking-wider text-gray-400">
                          Top category
                        </span>
                        <span className="text-sm font-bold text-gray-900 line-clamp-2 mt-0.5">
                          {metrics.topCategory}
                        </span>
                      </div>
                    </div>

                    <div className="w-full space-y-2.5">
                      {metrics.categories.map((c, idx) => {
                        const dotColor = SLICE_COLORS[idx % SLICE_COLORS.length];
                        const pct = Math.min(100, Math.max(0, Number(c.percent) || 0));
                        return (
                          <div
                            key={c.uuid ?? c.id ?? c.name}
                            className="flex items-center justify-between gap-3 text-sm"
                          >
                            <span className="inline-flex items-center gap-2 font-medium text-gray-800 truncate">
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: dotColor }}
                              />
                              <span className="truncate">{c.name}</span>
                            </span>
                            <span className="text-gray-900 font-semibold whitespace-nowrap">
                              {formatPeso(c.total)}{" "}
                              <span className="text-gray-400 font-normal ml-1.5">
                                {pct}%
                              </span>
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-7 rounded-2xl bg-[#f2fbf6] border border-green-200/80 px-4 py-3.5">
                <p className="text-xs font-bold text-green-800 flex items-center gap-1.5">
                  <span>💡</span>
                  <span>Savings tip this week</span>
                </p>
                <p className="text-xs text-gray-700 mt-1 leading-relaxed">
                  Bring home-cooked meals at least twice a week — you can save noticeably compared to buying meals out.
                </p>
              </div>
            </section>

            <div className="lg:col-span-5 flex flex-col gap-6">
              <section
                onClick={() => triggerBreathe("card-streak")}
                className={`bg-white rounded-3xl border border-gray-200/90 shadow-sm p-6 cursor-pointer ${
                  breathingKey === "card-streak" ? "tigom-click-breathe" : ""
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-gray-900">
                      No-spend challenge
                    </h2>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Days without impulse or non-essential spending
                    </p>
                  </div>
                  <div className="w-9 h-9 rounded-xl bg-green-50 text-green-700 flex items-center justify-center text-sm font-semibold">
                    🔥
                  </div>
                </div>

                <div className="mt-4 flex items-baseline gap-2">
                  <span className="text-3xl font-bold text-green-700">
                    {metrics.streakDays}
                  </span>
                  <span className="text-xs text-gray-500">day streak</span>
                </div>

                <div className="grid grid-cols-7 gap-1.5 mt-3">
                  {Array.from({ length: 7 }, (_, i) => (
                    <div
                      key={i}
                      className={`h-1.5 rounded-full ${
                        i < Math.min(7, metrics.streakDays)
                          ? "bg-emerald-500"
                          : "bg-gray-100"
                      }`}
                    />
                  ))}
                </div>

                <p className="text-xs text-gray-500 mt-3">
                  Keep your momentum going and stay intentional with non-essential purchases.
                </p>
              </section>

              <section
                onClick={() => triggerBreathe("card-impulse")}
                className={`bg-white rounded-3xl border border-gray-200/90 shadow-sm p-6 cursor-pointer ${
                  breathingKey === "card-impulse" ? "tigom-click-breathe" : ""
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-gray-900">
                      Impulse alert
                    </h2>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Non-essential expenses in the last 7 days
                    </p>
                  </div>
                  <div className="w-9 h-9 rounded-xl bg-gray-100 text-gray-600 flex items-center justify-center text-sm">
                    🔔
                  </div>
                </div>

                <p className="text-3xl font-bold text-gray-900 mt-4">
                  {metrics.impulseCount}×
                </p>
                <p className="text-xs text-gray-500 mt-2">
                  You&apos;re in a good spot. Try to keep non-essential items to three or fewer per week.
                </p>
                <div className="h-1.5 w-full rounded-full bg-gray-100 mt-3 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                    style={{
                      width: `${Math.min(100, (metrics.impulseCount / 3) * 100)}%`,
                    }}
                  />
                </div>
              </section>
            </div>
          </div>

          {/* Row 2: Weekly Summary */}
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            <section
              onClick={() => triggerBreathe("card-weekly-summary")}
              className={`lg:col-span-12 bg-white rounded-3xl border border-gray-200/90 shadow-sm p-6 sm:p-7 cursor-pointer ${
                breathingKey === "card-weekly-summary" ? "tigom-click-breathe" : ""
              }`}
            >
              <h2 className="text-lg font-bold text-gray-900">Weekly summary</h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Compare spending over the last 7 days against the previous 7 days.
              </p>

              <div className="grid grid-cols-2 gap-4 mt-5">
                <div className="rounded-2xl bg-[#f6f7f8] p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                    This week
                  </p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">
                    {formatPeso(metrics.currentWeekTotal)}
                  </p>
                </div>

                <div className="rounded-2xl bg-[#f6f7f8] p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                    Previous week
                  </p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">
                    {formatPeso(metrics.previousWeekTotal)}
                  </p>
                </div>
              </div>

              <p className="text-xs text-rose-600 font-medium mt-4">
                {metrics.previousWeekTotal === 0
                  ? "↑ No comparison data for the previous week yet."
                  : metrics.currentWeekTotal > metrics.previousWeekTotal
                  ? `↑ Higher by ${formatPeso(
                      metrics.currentWeekTotal - metrics.previousWeekTotal
                    )} compared to last week.`
                  : `↓ Lower by ${formatPeso(
                      metrics.previousWeekTotal - metrics.currentWeekTotal
                    )} compared to last week.`}
              </p>

              <div className="mt-6 pt-5 border-t border-gray-100">
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="text-gray-500 font-medium">Monthly budget</span>
                  <span className="font-bold text-gray-900">
                    {formatPeso(metrics.thisMonthTotal)} /{" "}
                    {formatPeso(metrics.monthlyBudget)}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-gray-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                    style={{ width: `${metrics.budgetPct}%` }}
                  />
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  {formatPeso(Math.max(0, metrics.remainingBudget))} remaining in your budget
                </p>
              </div>
            </section>
          </div>
        </div>
      )}
    </main>
  );
}
