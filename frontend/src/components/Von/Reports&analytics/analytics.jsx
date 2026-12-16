import React, { useEffect, useMemo, useState } from "react";
import { formatPeso, isInPeriod } from "../../Pauline/dashboardCalc";
import { getStoredUser, loadSettings } from "../settings";
import { onDataChanged } from "../../../lib/api";
import WeeklyMonthlyReports, {
  groupByCategory,
  sumAmounts,
} from "./weeklyMonthlyReports";

const API_BASE = "http://localhost:3001";

const SLICE_COLORS = ["#c26d12", "#15803d", "#0f766e", "#b45309", "#4d7c0f", "#64748b"];

const toLocalDate = (value) => {
  const text = String(value || "");
  return new Date(text.length === 10 ? `${text}T00:00:00` : text);
};

// Builds the donut chart from each category's share of the total
function buildDonutBackground(categories, total) {
  if (!total) return "conic-gradient(#e5e7eb 0deg 360deg)";

  let end = 0;
  const parts = categories.map((category, index) => {
    const start = end;
    end += (category.total / total) * 360;
    const color = SLICE_COLORS[index % SLICE_COLORS.length];
    return `${color} ${start.toFixed(1)}deg ${end.toFixed(1)}deg`;
  });

  return `conic-gradient(${parts.join(", ")})`;
}

export default function Analytics() {
  const user = getStoredUser();
  const userId = user?.id || user?.user_id;

  const [expenses, setExpenses] = useState([]);
  const [source, setSource] = useState(() => (userId ? "loading" : "logged-out"));

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;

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
    const stop = onDataChanged(load);

    return () => {
      cancelled = true;
      if (typeof stop === "function") stop();
    };
  }, [userId]);

  const metrics = useMemo(() => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(today);
    weekStart.setDate(today.getDate() - 6);
    const previousStart = new Date(today);
    previousStart.setDate(today.getDate() - 13);

    const monthList = expenses.filter((e) => isInPeriod(e.date, "monthly"));
    const monthTotal = sumAmounts(monthList);
    const categories = groupByCategory(monthList);

    const currentWeekTotal = sumAmounts(
      expenses.filter((e) => {
        const date = toLocalDate(e.date);
        return date >= weekStart && date <= now;
      })
    );
    const previousWeekTotal = sumAmounts(
      expenses.filter((e) => {
        const date = toLocalDate(e.date);
        return date >= previousStart && date < weekStart;
      })
    );

    const { budgetPeriod, budgetLimit } = loadSettings();
    const limit = Number(budgetLimit) || 0;
    const monthlyBudget = budgetPeriod === "weekly" ? limit * 4 : limit;

    return {
      monthTotal,
      categories,
      currentWeekTotal,
      previousWeekTotal,
      monthlyBudget,
      remainingBudget: Math.max(0, monthlyBudget - monthTotal),
      budgetPercent: monthlyBudget > 0 ? Math.min(100, (monthTotal / monthlyBudget) * 100) : 0,
      donutBackground: buildDonutBackground(categories, monthTotal),
    };
  }, [expenses]);

  const difference = metrics.currentWeekTotal - metrics.previousWeekTotal;

  return (
    <main className="min-h-screen bg-[#f8faf9] p-6 sm:p-10 text-gray-900">
      <div className="mb-8">
        <p className="uppercase tracking-[3px] text-green-700 font-semibold text-xs">
          Insights
        </p>
        <h1 className="text-3xl sm:text-4xl font-bold mt-1 tracking-tight">
          Reports &amp; analytics
        </h1>
        <p className="text-gray-500 mt-1.5 text-sm">
          See where your money goes and compare your spending.
        </p>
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
        <div className="h-96 rounded-3xl bg-white border border-gray-200 animate-pulse" />
      ) : (
        <div className="grid lg:grid-cols-12 gap-6 items-stretch">
          {/* Category breakdown */}
          <section className="lg:col-span-7 bg-white rounded-3xl border border-gray-200/90 shadow-sm p-6 sm:p-7">
            <div className="flex items-start justify-between gap-4 mb-6">
              <div>
                <h2 className="text-lg font-bold">Category breakdown</h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Spending this month by category
                </p>
              </div>
              <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-700 shrink-0">
                {formatPeso(metrics.monthTotal)} total
              </span>
            </div>

            {metrics.categories.length === 0 ? (
              <p className="text-sm text-gray-500 py-10">
                No expenses recorded this month yet.
              </p>
            ) : (
              <div className="flex flex-col sm:flex-row items-center gap-7">
                <div
                  className="w-44 h-44 rounded-full shrink-0 flex items-center justify-center"
                  style={{ background: metrics.donutBackground }}
                >
                  <div className="w-28 h-28 rounded-full bg-white flex flex-col items-center justify-center text-center px-2">
                    <span className="text-[9px] font-bold uppercase tracking-wider text-gray-400">
                      Top category
                    </span>
                    <span className="text-sm font-bold line-clamp-2 mt-0.5">
                      {metrics.categories[0].name}
                    </span>
                  </div>
                </div>

                <ul className="w-full space-y-2.5">
                  {metrics.categories.map((category, index) => (
                    <li
                      key={category.name}
                      className="flex items-center justify-between gap-3 text-sm"
                    >
                      <span className="inline-flex items-center gap-2 font-medium text-gray-800 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: SLICE_COLORS[index % SLICE_COLORS.length] }}
                        />
                        <span className="truncate">{category.name}</span>
                      </span>
                      <span className="font-semibold whitespace-nowrap">
                        {formatPeso(category.total)}
                        <span className="text-gray-400 font-normal ml-2">
                          {category.percent}%
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          {/* Spending analytics */}
          <section className="lg:col-span-5 bg-white rounded-3xl border border-gray-200/90 shadow-sm p-6 sm:p-7">
            <h2 className="text-lg font-bold">Spending analytics</h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Last 7 days compared with the 7 days before
            </p>

            <div className="grid grid-cols-2 gap-4 mt-5">
              <div className="rounded-2xl bg-[#f6f7f8] p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                  This week
                </p>
                <p className="text-2xl font-bold mt-1">
                  {formatPeso(metrics.currentWeekTotal)}
                </p>
              </div>
              <div className="rounded-2xl bg-[#f6f7f8] p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                  Previous week
                </p>
                <p className="text-2xl font-bold mt-1">
                  {formatPeso(metrics.previousWeekTotal)}
                </p>
              </div>
            </div>

            <p
              className={`text-xs font-medium mt-4 ${
                difference > 0 ? "text-rose-600" : "text-green-700"
              }`}
            >
              {metrics.previousWeekTotal === 0
                ? "No comparison data for the previous week yet."
                : difference === 0
                ? "Same as the previous week."
                : `${difference > 0 ? "↑ Higher" : "↓ Lower"} by ${formatPeso(
                    Math.abs(difference)
                  )} than the previous week.`}
            </p>

            <div className="mt-6 pt-5 border-t border-gray-100">
              <div className="flex items-center justify-between gap-3 text-xs mb-2">
                <span className="text-gray-500 font-medium">Monthly budget</span>
                <span className="font-bold">
                  {formatPeso(metrics.monthTotal)} / {formatPeso(metrics.monthlyBudget)}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-gray-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-500"
                  style={{ width: `${metrics.budgetPercent}%` }}
                />
              </div>
              <p className="text-xs text-gray-500 mt-2">
                {formatPeso(metrics.remainingBudget)} remaining in your budget
              </p>
            </div>
          </section>
        </div>
      )}

      {source === "server" && <WeeklyMonthlyReports expenses={expenses} />}
    </main>
  );
}