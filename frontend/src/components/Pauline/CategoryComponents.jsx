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
        style={{ color: "#0d2e4f" }}
        className="block text-sm font-semibold mb-2"
      >
        Monthly spending limit{" "}
        <span style={{ color: "#486b8a" }} className="font-normal">
          (optional)
        </span>
      </label>

      <div
        style={{
          backgroundColor: "#e1eff8",
          borderColor: "#cce2f0",
        }}
        className="flex items-center border rounded-2xl px-4 py-3 focus-within:ring-2 focus-within:ring-[#2fd3a0] focus-within:bg-[#f5faff] transition"
      >
        <span
          style={{ color: "#486b8a" }}
          className="text-xl font-bold mr-2"
        >
          ₱
        </span>
        <input
          id={id}
          type="number"
          min="0"
          step="any"
          placeholder="0"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          style={{ color: "#0d2e4f" }}
          className="w-full bg-transparent text-xl font-bold outline-none"
        />
      </div>

      <p style={{ color: "#486b8a" }} className="text-xs mt-1.5">
        Leave empty for no limit.
      </p>
    </div>
  );
}

// ---------- AddCategory ----------
function IconPicker({ value, onChange }) {
  return (
    <div>
      <p style={{ color: "#0d2e4f" }} className="block text-sm font-semibold mb-2.5">
        Icon
      </p>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Icon">
        {ICON_CHOICES.map((icon) => {
          const active = value === icon;
          return (
            <button
              key={icon}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(icon)}
              style={
                active
                  ? {
                      backgroundColor: "#d6f7ec",
                      borderColor: "#2fd3a0",
                      color: "#0d2e4f",
                    }
                  : {
                      backgroundColor: "#f5faff",
                      borderColor: "#cce2f0",
                      color: "#0d2e4f",
                    }
              }
              className="w-10 h-10 rounded-xl border text-lg flex items-center justify-center transition cursor-pointer"
            >
              {icon}
            </button>
          );
        })}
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
      style={{
        backgroundColor: "#f5faff",
        borderColor: "#cce2f0",
        color: "#16487a",
      }}
      className="border rounded-2xl p-6 shadow-xs space-y-5"
    >
      <h2 style={{ color: "#0d2e4f" }} className="text-xl font-bold">
        Add category
      </h2>

      <div>
        <label
          htmlFor="add-category-name"
          style={{ color: "#0d2e4f" }}
          className="block text-sm font-semibold mb-2"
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
          style={{
            backgroundColor: "#f5faff",
            borderColor: "#cce2f0",
            color: "#0d2e4f",
          }}
          className="w-full border rounded-xl px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#2fd3a0]"
        />
      </div>

      <IconPicker value={icon} onChange={setIcon} />
      <SpendingLimit id="add-category-limit" value={limit} onChange={setLimit} />

      {error && (
        <p role="alert" style={{ color: "#b91c1c" }} className="text-sm font-medium">
          {error}
        </p>
      )}

      <button
        type="submit"
        style={{
          backgroundColor: "#2fd3a0",
          color: "#0d2e4f",
        }}
        className="w-full font-bold py-3 rounded-xl text-sm transition cursor-pointer"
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
      style={{
        backgroundColor: "#f5faff",
        borderColor: "#2fd3a0",
        color: "#16487a",
      }}
      className="border rounded-2xl p-6 shadow-xs space-y-5"
    >
      <h2 style={{ color: "#0d2e4f" }} className="text-xl font-bold">
        Edit category
      </h2>

      <div>
        <label
          htmlFor="edit-category-name"
          style={{ color: "#0d2e4f" }}
          className="block text-sm font-semibold mb-2"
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
          style={{
            backgroundColor: "#f5faff",
            borderColor: "#cce2f0",
            color: "#0d2e4f",
          }}
          className="w-full border rounded-xl px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#2fd3a0]"
        />
      </div>

      <IconPicker value={icon} onChange={setIcon} />
      <SpendingLimit id="edit-category-limit" value={limit} onChange={setLimit} />

      {error && (
        <p role="alert" style={{ color: "#b91c1c" }} className="text-sm font-medium">
          {error}
        </p>
      )}

      <div className="flex gap-3">
        <button
          type="submit"
          style={{
            backgroundColor: "#2fd3a0",
            color: "#0d2e4f",
          }}
          className="flex-1 font-bold py-3 rounded-xl text-sm transition cursor-pointer"
        >
          Save Changes
        </button>
        <button
          type="button"
          onClick={onCancel}
          style={{
            backgroundColor: "#e1eff8",
            borderColor: "#cce2f0",
            color: "#0d2e4f",
          }}
          className="px-5 py-3 rounded-xl border text-sm font-semibold transition cursor-pointer"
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
    <section
      style={{
        backgroundColor: "#f5faff",
        borderColor: "#cce2f0",
        color: "#16487a",
      }}
      className="border rounded-2xl p-6 shadow-xs"
    >
      <div className="flex flex-wrap justify-between items-baseline gap-2 mb-5">
        <h2 style={{ color: "#0d2e4f" }} className="text-xl font-bold">
          Your categories
        </h2>
        <p style={{ color: "#486b8a" }} className="text-sm">
          {categories.length} categories · ₱{totalLimit.toLocaleString("en-PH")}{" "}
          total monthly limit
        </p>
      </div>

      {categories.length === 0 && (
        <p style={{ color: "#486b8a" }}>
          No categories yet. Add one to get started.
        </p>
      )}

      <ul className="space-y-3">
        {categories.map((cat) => {
          const isEditing = editingId === cat.id;
          return (
            <li
              key={cat.uuid ?? cat.id}
              style={
                isEditing
                  ? {
                      backgroundColor: "#d6f7ec",
                      borderColor: "#2fd3a0",
                    }
                  : {
                      backgroundColor: "#e1eff8",
                      borderColor: "#cce2f0",
                    }
              }
              className="flex items-center gap-4 rounded-2xl p-4 border transition"
            >
              <span
                style={{
                  backgroundColor: "#f5faff",
                  color: "#0d2e4f",
                }}
                className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0"
              >
                {cat.icon}
              </span>

              <div className="min-w-0 flex-1">
                <h3 style={{ color: "#0d2e4f" }} className="font-semibold truncate">
                  {cat.name}
                </h3>
                <p style={{ color: "#486b8a" }} className="text-sm">
                  {formatLimit(cat.limit)}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onEdit(cat.id)}
                aria-label={`Edit ${cat.name}`}
                style={{
                  backgroundColor: "#f5faff",
                  borderColor: "#cce2f0",
                  color: "#0d2e4f",
                }}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-sm font-semibold transition cursor-pointer"
              >
                <Pencil size={15} />
                Edit
              </button>

              <button
                type="button"
                onClick={() => handleDelete(cat)}
                aria-label={`Delete ${cat.name}`}
                style={{ color: "#486b8a" }}
                className="p-2 rounded-xl hover:bg-[#fef2f2] hover:text-[#b91c1c] transition cursor-pointer"
              >
                <Trash2 size={18} />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}