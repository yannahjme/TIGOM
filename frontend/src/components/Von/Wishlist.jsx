import React, { useEffect, useState } from "react";
import { BellRing, Trash2 } from "lucide-react";
import { formatPeso } from "../Pauline/dashboardCalc";
import { getStoredUser, loadSettings } from "./settings";

const API_BASE = "http://localhost:3001";

const WAIT_DAYS = 3; // cooling-off period before buying

const daysWaited = (addedAt) =>
  Math.floor((Date.now() - new Date(addedAt).getTime()) / 86400000);

export default function Wishlist() {
  const user = getStoredUser();
  const userId = user?.id || user?.user_id;

  const [items, setItems] = useState([]);
  const [remindersOn, setRemindersOn] = useState(
    () => loadSettings().impulseReminders
  );
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");

  const request = async (path, options) => {
    const res = await fetch(`${API_BASE}${path}`, options);
    if (!res.ok) throw new Error("Request failed");
    return res.json();
  };

  useEffect(() => {
    if (!userId) return;

    request(`/api/wishlist/${userId}`)
      .then(setItems)
      .catch(() => setError("Could not load your wishlist. Is the backend running?"));

    request(`/api/settings/${userId}`)
      .then((s) => setRemindersOn(s.impulseReminders))
      .catch(() => {});
  }, [userId]);

  const waiting = items.filter((i) => daysWaited(i.addedAt) < WAIT_DAYS);
  const total = items.reduce((sum, i) => sum + i.price, 0);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!name.trim() || !(Number(price) > 0)) return;

    try {
      const item = await request(`/api/wishlist/${userId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, price: Number(price) }),
      });
      setItems((prev) => [item, ...prev]);
      setName("");
      setPrice("");
      setError("");
    } catch {
      setError("Could not add the item. Is the backend running?");
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete "${item.name}" from your wishlist?`)) return;
    try {
      await request(`/api/wishlist/${userId}/${item.id}`, { method: "DELETE" });
      setItems((prev) => prev.filter((i) => i.id !== item.id));
      setError("");
    } catch {
      setError("Could not delete the item. Is the backend running?");
    }
  };

  return (
    <main className="p-6 sm:p-10">
      <div className="mb-8">
        <p className="uppercase tracking-[4px] text-green-700 font-semibold text-sm">
          My Goals
        </p>
        <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 mt-1">
          Wishlist
        </h1>
        <p className="text-gray-500 mt-2">
          List what you want to buy and give yourself time to think about it.
        </p>
      </div>

      {(!userId || error) && (
        <div
          role="alert"
          className="mb-6 rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700"
        >
          {userId ? error : "Log in to use your wishlist."}
        </div>
      )}

      {remindersOn && waiting.length > 0 && (
        <div
          role="status"
          className="mb-6 flex items-start gap-3 rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-800"
        >
          <BellRing size={20} className="shrink-0" />
          <p>
            Impulse purchase reminder: {waiting.length}{" "}
            {waiting.length === 1 ? "item is" : "items are"} still in the{" "}
            {WAIT_DAYS}-day waiting period. Ask yourself if you need it or just
            want it right now.
          </p>
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-6 items-start">
        <form
          onSubmit={handleAdd}
          className="bg-white rounded-3xl border border-gray-200 p-6 sm:p-8 space-y-4"
        >
          <h2 className="text-2xl font-bold text-gray-900">Add to wishlist</h2>

          <label className="block text-sm text-gray-500">
            Item name
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 border border-gray-200 p-2 rounded-lg w-full text-gray-900"
            />
          </label>

          <label className="block text-sm text-gray-500">
            Price (₱)
            <input
              type="number"
              required
              min="0.01"
              step="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="mt-1 border border-gray-200 p-2 rounded-lg w-full text-gray-900"
            />
          </label>

          <button
            type="submit"
            disabled={!userId}
            className="w-full bg-green-700 text-white px-5 py-2 rounded-xl hover:bg-green-800 disabled:opacity-60 cursor-pointer"
          >
            Add Wishlist
          </button>
        </form>

        <section className="lg:col-span-2 bg-white rounded-3xl border border-gray-200 p-6 sm:p-8">
          <div className="flex flex-wrap justify-between items-center gap-2 mb-6">
            <h2 className="text-2xl font-bold text-gray-900">My wishlist</h2>
            <p className="text-gray-500">Total: {formatPeso(total)}</p>
          </div>

          {items.length === 0 ? (
            <p className="text-gray-500">
              Your wishlist is empty. Add something you are thinking of buying.
            </p>
          ) : (
            <ul className="space-y-3">
              {items.map((item) => {
                const left = WAIT_DAYS - daysWaited(item.addedAt);
                return (
                  <li
                    key={item.id}
                    className="flex justify-between items-center gap-4 bg-gray-100 rounded-2xl p-5"
                  >
                    <div className="min-w-0">
                      <h3 className="font-bold text-gray-900 truncate">
                        {item.name}
                      </h3>
                      <p className="text-gray-900">{formatPeso(item.price)}</p>
                      {remindersOn && (
                        <p className="text-sm text-gray-500 mt-1">
                          {left > 0
                            ? `Wait ${left} more ${left === 1 ? "day" : "days"} before buying.`
                            : "Waiting period done. Do you still want it?"}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      aria-label={`Delete ${item.name}`}
                      className="p-2 rounded-xl text-gray-500 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 size={20} />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
