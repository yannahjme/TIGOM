import React, { useEffect, useState } from "react";
import {
  AddCategory,
  CategoryList,
  EditCategory,
} from "../components/categories/CategoryComponents";
import { getUserId } from "../lib/api";
import { categoriesKey, loadCategories } from "../lib/categories";

export default function Categories() {
  const storageKey = categoriesKey(getUserId());

  const [categories, setCategories] = useState(() => loadCategories(getUserId()));
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(categories));
    } catch {
      // Storage unavailable: categories just won't be remembered
    }
  }, [categories, storageKey]);

  // Returns a problem message, or null when the values are fine
  const check = ({ name, limit }, ignoreId) => {
    const clean = name.trim();
    if (!clean) return "Please enter a category name.";
    if (
      categories.some(
        (c) => c.id !== ignoreId && c.name.toLowerCase() === clean.toLowerCase()
      )
    ) {
      return "You already have a category with that name.";
    }
    if (limit !== "" && !(Number(limit) >= 0)) {
      return "Spending limit cannot be negative.";
    }
    return null;
  };

  const toCategory = ({ name, icon, limit }) => ({
    name: name.trim(),
    icon,
    limit: limit === "" ? null : Number(limit),
  });

  const handleAdd = (values) => {
    const problem = check(values);
    if (problem) return problem;

    setCategories((prev) => [...prev, { id: `cat-${Date.now()}`, ...toCategory(values) }]);
    setMessage(`Added "${values.name.trim()}".`);
    return null;
  };

  const handleSave = (id, values) => {
    const problem = check(values, id);
    if (problem) return problem;

    setCategories((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...toCategory(values) } : c))
    );
    setEditingId(null);
    setMessage(`Updated "${values.name.trim()}".`);
    return null;
  };

  const handleDelete = (id) => {
    const removed = categories.find((c) => c.id === id);
    setCategories((prev) => prev.filter((c) => c.id !== id));
    if (editingId === id) setEditingId(null);
    setMessage(`Deleted "${removed.name}".`);
  };

  const editing = categories.find((c) => c.id === editingId);

  return (
    <div className="min-h-screen bg-[#F7F8F5] text-gray-900 px-8 py-7">
      <div className="max-w-6xl mx-auto">
        <div className="mb-7">
          <h1 className="text-4xl font-bold text-gray-900">Categories</h1>
          <p className="text-sm text-gray-500 mt-1.5">
            Manage your spending categories and set a monthly limit for each.
          </p>
        </div>

        {message && (
          <p
            role="status"
            className="mb-5 rounded-2xl bg-[#EBF7F0] border border-[#006241]/30 px-4 py-3 text-sm text-[#006241]"
          >
            {message}
          </p>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7">
            <CategoryList
              categories={categories}
              editingId={editingId}
              onDelete={handleDelete}
              onEdit={(id) => {
                setEditingId(id);
                setMessage("");
              }}
            />
          </div>

          <div className="lg:col-span-5">
            {editing ? (
              <EditCategory
                key={editing.id}
                category={editing}
                onSave={handleSave}
                onCancel={() => setEditingId(null)}
              />
            ) : (
              <AddCategory onAdd={handleAdd} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
