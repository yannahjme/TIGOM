import React, { useMemo, useState } from "react";
import { formatPeso, isInPeriod } from "../../Pauline/dashboardCalc";
import GenerateReport from "./generateReport";
import { uuidv4 } from "../../../utils/uuid";

export const sumAmounts = (list) => list.reduce((sum, e) => sum + e.amount, 0);

export const groupByCategory = (list) => {
  const total = sumAmounts(list);
  const totals = {};
  list.forEach((e) => {
    totals[e.category] = (totals[e.category] || 0) + e.amount;
  });
  return Object.entries(totals)
    .map(([name, amount]) => ({
      uuid: uuidv4(),
      name,
      total: amount,
      percent: total > 0 ? Math.round((amount / total) * 100) : 0,
    }))
    .sort((a, b) => b.total - a.total);
};

const PERIODS = [
  { value: "weekly", label: "Weekly", range: "Last 7 days" },
  { value: "monthly", label: "Monthly", range: "This month" },
];

export default function WeeklyMonthlyReports({ expenses, isSample }) {
  const [period, setPeriod] = useState("weekly");

  const periodsWithUuid = useMemo(
    () => PERIODS.map((p) => ({ ...p, uuid: p.uuid || uuidv4() })),
    []
  );

  const current = periodsWithUuid.find((p) => p.value === period) || periodsWithUuid[0];
  const list = expenses.filter((e) => isInPeriod(e.date, period));
  const categories = groupByCategory(list);
  const total = sumAmounts(list);

  return (
    <section className="bg-white rounded-3xl border border-gray-200 p-6 sm:p-8 mt-6">
      <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            {current.label} report
          </h2>
          <p className="text-gray-500">{current.range}</p>
        </div>

        <div className="flex gap-2">
          {periodsWithUuid.map((p) => (
            <button
              key={p.uuid}
              type="button"
              aria-pressed={p.value === period}
              onClick={() => setPeriod(p.value)}
              className={`px-4 py-2 rounded-xl text-sm font-medium cursor-pointer ${
                p.value === period
                  ? "bg-green-100 text-green-800 font-semibold"
                  : "border border-gray-200 text-gray-700 hover:bg-green-50"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-4 mb-6">
        <div className="bg-gray-100 p-5 rounded-2xl">
          <p className="text-sm text-gray-500">Total Spent</p>
          <p className="text-3xl font-bold mt-2 text-gray-900">
            {formatPeso(total)}
          </p>
        </div>
        <div className="bg-gray-100 p-5 rounded-2xl">
          <p className="text-sm text-gray-500">Expenses Recorded</p>
          <p className="text-3xl font-bold mt-2 text-gray-900">{list.length}</p>
        </div>
      </div>

      <GenerateReport
        key={current.uuid}
        title={`TIGOM ${current.label} Report${isSample ? " (sample data)" : ""}`}
        expenses={list}
        categories={categories}
        total={total}
      />
    </section>
  );
}