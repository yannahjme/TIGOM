import React, { useMemo, useState } from "react";
import { Download, Share2 } from "lucide-react";
import { formatPeso } from "../../Pauline/dashboardCalc";
import { uuidv4 } from "../../../utils/uuid";

// Quote every cell and stop spreadsheet apps from running it as a formula
const csvCell = (value) => {
  const text = String(value ?? "");
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
};

export default function GenerateReport({ title, expenses, categories, total }) {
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

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title, text: summary });
        setMessage("Report shared.");
      } else {
        await navigator.clipboard.writeText(summary);
        setMessage("Report copied. Paste it where you want to share it.");
      }
    } catch (err) {
      if (err?.name !== "AbortError") setMessage("Could not share the report.");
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