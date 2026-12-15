import React, { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";

// All Categories page components live in this one file:
// SpendingLimit, AddCategory, EditCategory and CategoryList (with delete).

// ---------- Data ----------
const ICON_CHOICES = [
  "🍔", "🚌", "🎓", "🧴", "🎮", "📦",
  "🛍️", "🏠", "💊", "📱", "🎁", "💡",
];

const formatLimit = (limit) =>
  limit === null || limit === undefined
    ? "No limit set"
    : `₱${Number(limit).toLocaleString("en-PH")} / month`;

// ---------- SpendingLimit ----------
// Monthly spending limit input, used by Add and Edit category
export function SpendingLimit({ id, value, onChange }) {
  return (
    <div>
      <label
        htmlFor={id}
        className="block text-sm font-semibold text-gray-800 mb-2"
      >
        Monthly spending limit{" "}
        <span className="font-normal text-gray-400">(optional)</span>
      </label>

      <div className="flex items-center bg-[#F4F5F2] border border-gray-200 rounded-2xl px-4 py-3 focus-within:ring-2 focus-within:ring-[#006241] focus-within:bg-white transition">
        <span className="text-xl font-bold text-gray-400 mr-2">₱</span>
        <input
          id={id}
          type="number"
          min="0"
          step="any"
          placeholder="0"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full bg-transparent text-xl font-bold text-gray-900 placeholder-gray-400 outline-none"
        />
      </div>

      <p className="text-xs text-gray-400 mt-1.5">Leave empty for no limit.</p>
    </div>
  );
}

// ---------- AddCategory ----------
function IconPicker({ value, onChange }) {
  return (
    <div>
      <p className="block text-sm font-semibold text-gray-800 mb-2.5">Icon</p>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Icon">
        {ICON_CHOICES.map((icon) => (
          <button
            key={icon}
            type="button"
            role="radio"
            aria-checked={value === icon}
            onClick={() => onChange(icon)}
            className={`w-10 h-10 rounded-xl border text-lg flex items-center justify-center transition ${
              value === icon
                ? "bg-[#EBF7F0] border-[#006241]"
                : "bg-white border-gray-200 hover:bg-gray-50"
            }`}
          >
            {icon}
          </button>
        ))}
      </div>
    </div>
  );
}

export function AddCategory({ onAdd }) {
  const [name, setName] = useState("");
  const [icon, setIcon] = useState(ICON_CHOICES[0]);
  const [limit, setLimit] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    const problem = onAdd({ name, icon, limit });

    if (problem) {
      setError(problem);
      return;
    }
    setName("");
    setIcon(ICON_CHOICES[0]);
    setLimit("");
    setError("");
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white border border-gray-200/80 rounded-2xl p-6 shadow-2xs space-y-5"
    >
      <h2 className="text-xl font-bold text-gray-900">Add category</h2>

      <div>
        <label
          htmlFor="add-category-name"
          className="block text-sm font-semibold text-gray-800 mb-2"
        >
          Category name
        </label>
        <input
          id="add-category-name"
          type="text"
          required
          maxLength="30"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g., Subscriptions"
          className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm text-gray-800 placeholder-gray-400 outline-none focus:ring-2 focus:ring-[#006241]"
        />
      </div>

      <IconPicker value={icon} onChange={setIcon} />
      <SpendingLimit id="add-category-limit" value={limit} onChange={setLimit} />

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

      <button
        type="submit"
        className="w-full bg-[#006241] hover:bg-[#004f34] text-white font-semibold py-3 rounded-xl text-sm transition cursor-pointer"
      >
        Add Category
      </button>
    </form>
  );
}

// ---------- EditCategory ----------
export function EditCategory({ category, onSave, onCancel }) {
  const [name, setName] = useState(category.name);
  const [icon, setIcon] = useState(category.icon);
  const [limit, setLimit] = useState(category.limit ?? "");
  const [error, setError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    const problem = onSave(category.id, { name, icon, limit });
    if (problem) setError(problem);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white border border-[#006241] rounded-2xl p-6 shadow-2xs space-y-5"
    >
      <h2 className="text-xl font-bold text-gray-900">Edit category</h2>

      <div>
        <label
          htmlFor="edit-category-name"
          className="block text-sm font-semibold text-gray-800 mb-2"
        >
          Category name
        </label>
        <input
          id="edit-category-name"
          type="text"
          required
          maxLength="30"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm text-gray-800 outline-none focus:ring-2 focus:ring-[#006241]"
        />
      </div>

      <IconPicker value={icon} onChange={setIcon} />
      <SpendingLimit id="edit-category-limit" value={limit} onChange={setLimit} />

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

      <div className="flex gap-3">
        <button
          type="submit"
          className="flex-1 bg-[#006241] hover:bg-[#004f34] text-white font-semibold py-3 rounded-xl text-sm transition cursor-pointer"
        >
          Save Changes
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="px-5 py-3 rounded-xl border border-gray-200 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition cursor-pointer"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

// ---------- CategoryList ----------
export function CategoryList({ categories, editingId, onEdit, onDelete }) {
  const handleDelete = (cat) => {
    if (window.confirm(`Delete "${cat.name}"?`)) onDelete(cat.id);
  };

  const totalLimit = categories.reduce((sum, c) => sum + (c.limit || 0), 0);

  return (
    <section className="bg-white border border-gray-200/80 rounded-2xl p-6 shadow-2xs">
      <div className="flex flex-wrap justify-between items-baseline gap-2 mb-5">
        <h2 className="text-xl font-bold text-gray-900">Your categories</h2>
        <p className="text-sm text-gray-500">
          {categories.length} categories · ₱{totalLimit.toLocaleString("en-PH")}{" "}
          total monthly limit
        </p>
      </div>

      {categories.length === 0 && (
        <p className="text-gray-500">
          No categories yet. Add one to get started.
        </p>
      )}

      <ul className="space-y-3">
        {categories.map((cat) => (
          <li
            key={cat.id}
            className={`flex items-center gap-4 rounded-2xl p-4 border transition ${
              editingId === cat.id
                ? "bg-[#EBF7F0] border-[#006241]"
                : "bg-[#F4F5F2] border-transparent"
            }`}
          >
            <span className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center text-2xl shrink-0">
              {cat.icon}
            </span>

            <div className="min-w-0 flex-1">
              <h3 className="font-semibold text-gray-900 truncate">
                {cat.name}
              </h3>
              <p className="text-sm text-gray-500">{formatLimit(cat.limit)}</p>
            </div>

            <button
              type="button"
              onClick={() => onEdit(cat.id)}
              aria-label={`Edit ${cat.name}`}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-gray-200 bg-white text-sm font-semibold text-gray-700 hover:bg-gray-50 transition cursor-pointer"
            >
              <Pencil size={15} />
              Edit
            </button>

            <button
              type="button"
              onClick={() => handleDelete(cat)}
              aria-label={`Delete ${cat.name}`}
              className="p-2 rounded-xl text-gray-500 hover:bg-red-50 hover:text-red-600 transition cursor-pointer"
            >
              <Trash2 size={18} />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
