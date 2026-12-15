import React, { useState } from "react";
import { formatPeso } from "../../Pauline/dashboardCalc";
import ProgressBar from "./ProgressBar";

export default function GoalCard({ goal, onSave }) {
  const [saved, setSaved] = useState(goal.saved);
  const percent = Math.min(100, Math.floor((goal.saved / goal.target) * 100));
  const date = new Date(`${goal.targetDate}T00:00:00`).toLocaleDateString(
    "en-PH",
    { month: "short", day: "numeric", year: "numeric" }
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(goal.id, Number(saved), goal.uuid);
  };

  return (
    <li key={goal.uuid ?? goal.id} className="bg-gray-100 rounded-2xl p-5">
      <div className="flex justify-between gap-4">
        <h3 className="font-bold text-gray-900 break-words min-w-0">
          {goal.name}
        </h3>
        <span className="font-semibold text-green-700">{percent}%</span>
      </div>
      <p className="text-gray-900 mb-3">
        {formatPeso(goal.saved)} of {formatPeso(goal.target)}
      </p>

      <ProgressBar percent={percent} label={`${goal.name} progress`} />

      <p className="text-sm text-gray-500 mt-2">
        {percent >= 100 ? "Goal reached!" : `Target date: ${date}`}
      </p>

      <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-2 mt-3">
        <label className="text-sm text-gray-500">
          Current saved amount (₱)
          <input
            type="number"
            required
            min="0"
            step="0.01"
            value={saved}
            onChange={(e) => setSaved(e.target.value)}
            className="block mt-1 border border-gray-200 bg-white p-2 rounded-lg w-44 text-gray-900"
          />
        </label>
        <button
          type="submit"
          className="bg-green-700 text-white px-5 py-2 rounded-xl hover:bg-green-800 cursor-pointer"
        >
          Update
        </button>
      </form>
    </li>
  );
}