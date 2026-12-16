import React, { useMemo, useState } from "react";
import { Download, Share2 } from "lucide-react";
import { formatPeso, isInPeriod } from "../../Pauline/dashboardCalc";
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

const csvCell = (value) => {
  const text = String(value ?? "");
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
};

// Generate, export and share the selected report
function GenerateReport({ title, expenses, categories, total }) {
  const [generated, setGenerated] = useState(false);
  const [message, setMessage] = useState("");

  const categoryRows = useMemo(
    () =>
      categories.map((c) => ({
        ...c,
        uuid: c.uuid || uuidv4(),
      })),
    [categories]
  );

  const summary = [
    title,
    `Date generated: ${new Date().toLocaleDateString("en-PH")}`,
    `Total spent: ${formatPeso(total)}`,
    ...categoryRows.map(
      (c) => `${c.name}: ${formatPeso(c.total)} (${c.percent}%)`
    ),
  ].join("\n");

  const handleExport = () => {
    const reportUuid = uuidv4();
    const rows = [
      ["Report ID", "Date", "Category", "Amount"],
      ...expenses.map((e) => [
        e.uuid || reportUuid,
        e.date.slice(0, 10),
        e.category,
        e.amount,
      ]),
      [reportUuid, "", "Total", total],
    ];
    const csv = "\uFEFF" + rows.map((r) => r.map(csvCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" })
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `${title.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    setMessage("Report exported.");
  };

  // Uses the device's share menu; copies the report if sharing isn't available
  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title, text: summary });
        setMessage("Report shared.");
        return;
      } catch (err) {
        if (err?.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(summary);
      setMessage("Report copied. Paste it where you want to share it.");
    } catch {
      setMessage("Could not share the report.");
    }
  };

  const outlineButton =
    "flex items-center gap-2 border border-gray-200 px-5 py-2 rounded-xl text-gray-700 hover:bg-gray-50 cursor-pointer";

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setGenerated(true)}
          className="bg-green-700 text-white px-5 py-2 rounded-xl hover:bg-green-800 cursor-pointer"
        >
          Generate Report
        </button>

        {generated && (
          <>
            <button type="button" onClick={handleExport} className={outlineButton}>
              <Download size={18} />
              Export CSV
            </button>
            <button type="button" onClick={handleShare} className={outlineButton}>
              <Share2 size={18} />
              Share
            </button>
          </>
        )}
      </div>

      {generated && (
        <pre className="mt-4 bg-gray-100 rounded-2xl p-5 text-sm text-gray-800 whitespace-pre-wrap font-sans">
          {expenses.length ? summary : `${title}\nNo expenses in this period.`}
        </pre>
      )}

      {message && (
        <p role="status" className="mt-3 text-sm text-green-800">
          {message}
        </p>
      )}
    </div>
  );
}

export default function WeeklyMonthlyReports({ expenses }) {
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
        title={`TIGOM ${current.label} Report`}
        expenses={list}
        categories={categories}
        total={total}
      />
    </section>
  );
}
