import React, { useEffect, useState } from "react";
import {
  AddCategory,
  CategoryList,
  EditCategory,
} from "../../components/Pauline/CategoryComponents";
import { getUserId } from "../../lib/api";
import { categoriesKey, loadCategories } from "../../lib/categories";
import { uuidv4 } from "../../utils/uuid";

export default function Categories() {
  const storageKey = categoriesKey(getUserId());

  const [categories, setCategories] = useState(() =>
    loadCategories(getUserId()).map((c) => ({ ...c, uuid: c.uuid || uuidv4() }))
  );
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

    const idUuid = uuidv4();
    setCategories((prev) => [
      ...prev,
      { id: `cat-${idUuid}`, uuid: idUuid, ...toCategory(values) },
    ]);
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
    <div
      style={{ backgroundColor: "#eaf4fa", color: "#16487a" }}
      className="min-h-screen px-8 py-7"
    >
      <div className="max-w-6xl mx-auto">
        <div className="mb-7">
          <h1 style={{ color: "#0d2e4f" }} className="text-4xl font-bold">
            Categories
          </h1>
          <p style={{ color: "#486b8a" }} className="text-sm mt-1.5">
            Manage your spending categories and set a monthly limit for each.
          </p>
        </div>

        {message && (
          <p
            role="status"
            style={{
              backgroundColor: "#d6f7ec",
              borderColor: "#9cebd2",
              color: "#0d2e4f",
            }}
            className="mb-5 rounded-2xl border px-4 py-3 text-sm font-medium"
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
                key={editing.uuid ?? editing.id}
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