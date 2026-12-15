import React, { useEffect, useState } from "react";
import { formatPeso, isInPeriod } from "../../Pauline/dashboardCalc";
import { mockDashboard } from "../../Pauline/mockDashboard";
import { getStoredUser } from "../settings";
import { onDataChanged } from "../../../lib/api";
import WeeklyMonthlyReports, {
  groupByCategory,
  sumAmounts,
} from "./weeklyMonthlyReports";

const API_BASE = "http://localhost:3001";

// Read "YYYY-MM-DD" as a local date, not UTC
const toLocalDate = (value) =>
  new Date(value?.length === 10 ? `${value}T00:00:00` : value);

const sampleExpenses = mockDashboard.transactions.filter(
  (t) => t.type === "expense"
);

export default function Analytics() {
  const user = getStoredUser();
  const userId = user?.id || user?.user_id;

  const [expenses, setExpenses] = useState([]);
  const [source, setSource] = useState("loading");

  useEffect(() => {
    let cancelled = false;

    if (!userId) {
      setExpenses(sampleExpenses);
      setSource("sample");
      return;
    }

    const load = () =>
      fetch(`${API_BASE}/api/reports/${userId}`)
        .then((res) => (res.ok ? res.json() : Promise.reject()))
        .then((rows) => {
          if (cancelled) return;
          setExpenses(rows);
          setSource("server");
        })
        // Never show made-up numbers to a logged-in user
        .catch(() => {
          if (cancelled) return;
          setExpenses([]);
          setSource("error");
        });

    load();
    const stop = onDataChanged(load);
    return () => {
      cancelled = true;
      stop();
    };
  }, [userId]);

  const now = new Date();
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);

  const thisMonthList = expenses.filter((e) => isInPeriod(e.date, "monthly"));
  const thisMonth = sumAmounts(thisMonthList);
  const previousMonth = sumAmounts(
    expenses.filter((e) => {
      const d = toLocalDate(e.date);
      return (
        d.getMonth() === lastMonth.getMonth() &&
        d.getFullYear() === lastMonth.getFullYear()
      );
    })
  );
  const categories = groupByCategory(thisMonthList);

  const days = Array.from({ length: 7 }, (_, i) => {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6 + i);
    return {
      label: day.toLocaleDateString("en-PH", { weekday: "short" }),
      total: sumAmounts(
        expenses.filter(
          (e) => toLocalDate(e.date).toDateString() === day.toDateString()
        )
      ),
    };
  });
  const highestDay = Math.max(...days.map((d) => d.total), 1);

  const stats = [
    { label: "Spent This Month", value: formatPeso(thisMonth) },
    { label: "Spent Last Month", value: formatPeso(previousMonth) },
    { label: "Daily Average", value: formatPeso(thisMonth / now.getDate()) },
    { label: "Top Category", value: categories[0]?.name || "None" },
  ];

  return (
    <main className="p-6 sm:p-10">
      <div className="mb-8">
        <p className="uppercase tracking-[4px] text-green-700 font-semibold text-sm">
          Reports
        </p>
        <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 mt-1">
          Analytics
        </h1>
        <p className="text-gray-500 mt-2">
          See where your money goes and export your reports.
        </p>
      </div>

      {source === "error" && (
        <div role="alert" className="mb-6 rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          Could not load your expenses. Make sure the backend is running.
        </div>
      )}

      {source === "sample" && (
        <div className="mb-6 rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-800">
          Showing sample data. Log in to see your own expenses.
        </div>
      )}

      {source === "loading" ? (
        <p className="text-gray-500">Loading your expenses...</p>
      ) : (
        <>
          <div className="grid lg:grid-cols-2 gap-6">
            <section className="bg-white rounded-3xl border border-gray-200 p-6 sm:p-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">
                Spending analytics
              </h2>

              <div className="grid grid-cols-2 gap-4">
                {stats.map((s) => (
                  <div key={s.label} className="bg-gray-100 p-5 rounded-2xl">
                    <p className="text-sm text-gray-500">{s.label}</p>
                    <p className="text-2xl font-bold mt-2 text-gray-900 break-words">
                      {s.value}
                    </p>
                  </div>
                ))}
              </div>

              <h3 className="font-bold text-gray-900 mt-8 mb-4">Last 7 days</h3>
              <ul className="flex gap-2">
                {days.map((d) => (
                  <li key={d.label} className="flex-1 min-w-0 text-center">
                    <div className="h-32 flex items-end bg-gray-100 rounded-lg overflow-hidden">
                      <div
                        className="w-full bg-green-700"
                        style={{ height: `${(d.total / highestDay) * 100}%` }}
                      />
                    </div>
                    <p className="text-xs text-gray-500 mt-2">{d.label}</p>
                    <p className="text-xs font-semibold text-gray-900 truncate">
                      {formatPeso(d.total)}
                    </p>
                  </li>
                ))}
              </ul>
            </section>

            <section className="bg-white rounded-3xl border border-gray-200 p-6 sm:p-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-1">
                Category breakdown
              </h2>
              <p className="text-gray-500 mb-6">This month</p>

              {categories.length === 0 ? (
                <p className="text-gray-500">No expenses this month yet.</p>
              ) : (
                <ul className="space-y-5">
                  {categories.map((c) => (
                    <li key={c.name}>
                      <div className="flex justify-between gap-4 mb-2 text-sm">
                        <span className="font-semibold text-gray-900">
                          {c.name}
                        </span>
                        <span className="text-gray-500">
                          {formatPeso(c.total)} ({c.percent}%)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-green-700"
                          style={{ width: `${c.percent}%` }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <WeeklyMonthlyReports expenses={expenses} isSample={source === "sample"} />
        </>
      )}
    </main>
  );
}
