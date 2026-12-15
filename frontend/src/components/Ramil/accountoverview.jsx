import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, getUserId, notifyDataChanged, onDataChanged } from "../../lib/api";

const ACCOUNT_TYPES = ["Cash", "E-Wallet", "Bank", "Savings"];

const peso = (n) =>
  "₱" +
  Number(n || 0).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const emptyForm = { name: "", type: "Cash", balance: "" };

// Your wallets. The sum of their balances is the Dashboard's "Total balance".
export default function AccountOverview() {
  const navigate = useNavigate();
  const userId = getUserId();

  const [accounts, setAccounts] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(Boolean(userId));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ error: false, text: "" });

  const load = useCallback(async () => {
    if (!userId) return;
    try {
      setAccounts(await api(`/api/accounts/${userId}`));
    } catch (err) {
      setMessage({ error: true, text: err.message });
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    load();
    // An entry added elsewhere changes a wallet balance, so reload
    return onDataChanged(load);
  }, [load]);

  const total = accounts.reduce((sum, a) => sum + Number(a.balance || 0), 0);

  const startEdit = (account) => {
    setEditingId(account.id);
    setForm({ name: account.name, type: account.type, balance: String(account.balance) });
    setMessage({ error: false, text: "" });
  };

  const reset = () => {
    setEditingId(null);
    setForm(emptyForm);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!userId) return setMessage({ error: true, text: "Please log in first." });
    if (form.balance !== "" && !Number.isFinite(Number(form.balance))) {
      return setMessage({ error: true, text: "Balance must be a number." });
    }

    setSaving(true);
    try {
      const body = {
        user_id: userId,
        account_name: form.name.trim(),
        account_type: form.type,
        balance: form.balance === "" ? 0 : Number(form.balance),
      };
      if (editingId) {
        await api(`/api/accounts/${editingId}`, { method: "PUT", body });
      } else {
        await api("/api/accounts", { method: "POST", body });
      }
      setMessage({ error: false, text: editingId ? "Wallet updated." : "Wallet added." });
      reset();
      await load();
      notifyDataChanged(); // Dashboard total balance follows
    } catch (err) {
      setMessage({ error: true, text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (account) => {
    if (!window.confirm(`Delete "${account.name}"? Its balance will leave your total.`)) return;
    try {
      await api(`/api/accounts/${account.id}`, { method: "DELETE" });
      if (editingId === account.id) reset();
      await load();
      notifyDataChanged();
    } catch (err) {
      setMessage({ error: true, text: err.message });
    }
  };

  const inputClass =
    "w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm text-gray-800 outline-none focus:ring-2 focus:ring-[#006241]";

  return (
    <div className="min-h-screen bg-[#F7F8F5] text-gray-900 px-8 py-7">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-7">
          <div>
            <p className="uppercase tracking-[0.2em] text-xs font-semibold text-gray-500">
              YOUR MONEY
            </p>
            <h1 className="text-4xl font-bold text-gray-900 mt-1">Account Overview</h1>
            <p className="text-sm text-gray-500 mt-1">
              Your wallets and starting balances. Together they make your total balance.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate("/dashboard")}
            className="px-5 py-2.5 rounded-xl bg-[#006241] hover:bg-[#004f34] text-white text-sm font-semibold transition"
          >
            Go to dashboard →
          </button>
        </div>

        {message.text && (
          <p
            role="status"
            className={`mb-5 rounded-2xl border px-4 py-3 text-sm ${
              message.error
                ? "bg-red-50 border-red-200 text-red-700"
                : "bg-[#EBF7F0] border-[#006241]/30 text-[#006241]"
            }`}
          >
            {message.text}
          </p>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-7 bg-white border border-gray-200/80 rounded-2xl p-6 shadow-2xs">
            <p className="uppercase text-[11px] font-semibold tracking-wider text-gray-400">
              TOTAL BALANCE
            </p>
            <p className="text-4xl font-bold text-gray-900 mt-1">{peso(total)}</p>

            {loading ? (
              <p className="text-sm text-gray-500 mt-6">Loading wallets...</p>
            ) : accounts.length === 0 ? (
              <p className="text-sm text-gray-500 mt-6">
                No wallet yet. Add one on the right, or record income in Add Expense
                and a Cash wallet is created for you.
              </p>
            ) : (
              <ul className="mt-6 divide-y divide-gray-100">
                {accounts.map((a) => (
                  <li key={a.id} className="py-3.5 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="font-semibold text-gray-900 truncate">{a.name}</p>
                      <p className="text-xs text-gray-500">{a.type}</p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-bold text-gray-900">{peso(a.balance)}</span>
                      <button
                        type="button"
                        onClick={() => startEdit(a)}
                        className="px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(a)}
                        className="px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-red-50 hover:text-red-600"
                      >
                        Delete
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <form
            onSubmit={handleSubmit}
            className="lg:col-span-5 bg-white border border-gray-200/80 rounded-2xl p-6 shadow-2xs space-y-4"
          >
            <h2 className="text-xl font-bold text-gray-900">
              {editingId ? "Edit wallet" : "Add a wallet"}
            </h2>

            <label className="block text-sm font-semibold text-gray-800">
              Name
              <input
                required
                className={`${inputClass} mt-1.5 font-normal`}
                placeholder="e.g., GCash"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </label>

            <label className="block text-sm font-semibold text-gray-800">
              Type
              <select
                className={`${inputClass} mt-1.5 font-normal`}
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
              >
                {ACCOUNT_TYPES.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>

            <label className="block text-sm font-semibold text-gray-800">
              {editingId ? "Balance (₱)" : "Starting balance (₱)"}
              <input
                type="number"
                step="any"
                className={`${inputClass} mt-1.5 font-normal`}
                placeholder="0"
                value={form.balance}
                onChange={(e) => setForm({ ...form, balance: e.target.value })}
              />
            </label>

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={saving || !userId}
                className="flex-1 bg-[#006241] hover:bg-[#004f34] disabled:opacity-60 text-white font-semibold py-3 rounded-xl text-sm"
              >
                {saving ? "Saving..." : editingId ? "Save changes" : "Add wallet"}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={reset}
                  className="px-5 py-3 rounded-xl border border-gray-200 text-sm font-semibold text-gray-800 hover:bg-gray-50"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
