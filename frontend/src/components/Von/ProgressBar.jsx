import React from "react";

export default function ProgressBar({ percent, label }) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-3 rounded-full bg-white overflow-hidden"
    >
      <div
        className="h-full rounded-full bg-green-700"
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}
