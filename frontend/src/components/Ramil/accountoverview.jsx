import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, getUserId, notifyDataChanged, onDataChanged } from "../../lib/api";

const ACCOUNT_TYPES = ["Cash", "E-Wallet", "Bank", "Savings"];

const INCOME_SOURCES = [
  { id: "allowance", label: "Allowance" },
  { id: "part-time-gig", label: "Part-Time / Gig" },
  { id: "gift-bonus", label: "Gift / Bonus" },
  { id: "refund", label: "Refund" },
  { id: "salary", label: "Salary" },
  { id: "freelance", label: "Freelance" },
  { id: "business", label: "Business / Side Hustle" },
  { id: "investments", label: "Investments / Dividends" },
  { id: "cashback", label: "Cashback / Rebate" },
  { id: "other", label: "Other" },
];

const peso = (n) =>
  "₱" +
  Number(n || 0).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const pesoShort = (n) => {
  const num = Number(n || 0);
  if (Number.isInteger(num)) {
    return "₱" + num.toLocaleString("en-PH");
  }
  return peso(num);
};

const emptyForm = { name: "", type: "Cash", balance: "" };

const normalizeText = (value) => String(value || "").trim().toLowerCase();

const matchIncomeSource = (tx) => {
  const candidates = [
    tx.income_source,
    tx.source,
    tx.category,
    tx.category_name,
    tx.title,
    tx.description,
    tx.note,
  ]
    .filter(Boolean)
    .map(normalizeText);

  for (const src of INCOME_SOURCES) {
    const label = src.label.toLowerCase();
    const parts = label.split(/[\s/&]+/).filter((p) => p.length > 2);
    if (
      candidates.some(
        (c) => c === label || c.includes(label) || parts.some((part) => c.includes(part))
      )
    ) {
      return src.label;
    }
  }
  return "Other";
};

const isIncomeTransaction = (tx) => {
  const kind = normalizeText(tx.type || tx.transaction_type || tx.kind || tx.entry_type);
  if (["income", "credit", "deposit", "received"].includes(kind)) return true;
  if (["expense", "debit", "withdrawal", "spent"].includes(kind)) return false;
  return Number(tx.amount || 0) > 0;
};

// Your wallets. The sum of their balances is the Dashboard's "Total balance".
export default function AccountOverview() {
  const navigate = useNavigate();
  const userId = getUserId();

  const [accounts, setAccounts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(Boolean(userId));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ error: false, text: "" });

  // Quick income selector state
  const [selectedSource, setSelectedSource] = useState("Allowance");
  const [incomeAmount, setIncomeAmount] = useState("");
  const [incomeWalletId, setIncomeWalletId] = useState("");
  const [incomeNote, setIncomeNote] = useState("");
  const [recordingIncome, setRecordingIncome] = useState(false);

  const load = useCallback(async () => {
    if (!userId) return;
    try {
      const [acctData, txResult] = await Promise.all([
        api(`/api/accounts/${userId}`),
        api(`/api/transactions/${userId}`).catch(() => []),
      ]);

      const list = Array.isArray(acctData) ? acctData : [];
      setAccounts(list);
      setTransactions(Array.isArray(txResult) ? txResult : []);

      setIncomeWalletId((prev) => {
        if (prev && list.some((a) => String(a.id) === String(prev))) return prev;
        return list[0]?.id ? String(list[0].id) : "";
      });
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

  const receivedBySource = useMemo(() => {
    const totals = Object.fromEntries(INCOME_SOURCES.map((s) => [s.label, 0]));
    for (const tx of transactions) {
      if (!isIncomeTransaction(tx)) continue;
      const amt = Math.abs(Number(tx.amount || 0));
      if (!amt) continue;
      const matched = matchIncomeSource(tx);
      totals[matched] = (totals[matched] || 0) + amt;
    }
    return totals;
  }, [transactions]);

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

  const handleRecordIncome = async (e) => {
    e.preventDefault();
    if (!userId) return setMessage({ error: true, text: "Please log in first." });

    const amount = Number(incomeAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      return setMessage({ error: true, text: "Enter a valid income amount greater than 0." });
    }

    setRecordingIncome(true);
    try {
      let targetAccount = accounts.find((a) => String(a.id) === String(incomeWalletId));

      // Create a default Cash wallet if the user doesn't have any wallet yet
      if (!targetAccount) {
        const created = await api("/api/accounts", {
          method: "POST",
          body: {
            user_id: userId,
            account_name: "Cash",
            account_type: "Cash",
            balance: 0,
          },
        });
        targetAccount = created?.id ? created : created?.account || created;
      }

      const description = incomeNote.trim()
        ? `${selectedSource} — ${incomeNote.trim()}`
        : selectedSource;

      await api("/api/transactions", {
        method: "POST",
        body: {
          user_id: userId,
          account_id: targetAccount.id,
          type: "income",
          category: selectedSource,
          income_source: selectedSource,
          amount,
          description,
        },
      });

      if (targetAccount?.id) {
        const currentBal = Number(targetAccount.balance || 0);
        await api(`/api/accounts/${targetAccount.id}`, {
          method: "PUT",
          body: {
            user_id: userId,
            account_name: targetAccount.name,
            account_type: targetAccount.type,
            balance: currentBal + amount,
          },
        });
      }

      setMessage({
        error: false,
        text: `Recorded ${peso(amount)} from ${selectedSource}.`,
      });
      setIncomeAmount("");
      setIncomeNote("");
      await load();
      notifyDataChanged();
    } catch (err) {
      setMessage({ error: true, text: err.message });
    } finally {
      setRecordingIncome(false);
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
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <p className="uppercase text-[11px] font-semibold tracking-wider text-gray-400">
                  TOTAL BALANCE
                </p>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#EBF7F0] text-[#006241]">
                  {accounts.length} {accounts.length === 1 ? "account" : "accounts"}
                </span>
              </div>
            </div>
            <p className="text-4xl font-bold text-gray-900 mt-2">{peso(total)}</p>

            {loading ? (
              <p className="text-sm text-gray-500 mt-6">Loading wallets...</p>
            ) : accounts.length === 0 ? (
              <p className="text-sm text-gray-500 mt-6">
                No wallet yet. Add one on the right, or record income below and a Cash
                wallet is created for you.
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

        {/* Income Selection Section */}
        <section className="mt-6 bg-white border border-gray-200/80 rounded-2xl p-6 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
            <div>
              <h2 className="text-xl font-bold text-gray-900">Income</h2>
              <p className="text-sm text-gray-500">
                Select a source of income to log money into your wallet.
              </p>
            </div>
            <span className="text-xs font-medium text-gray-500">
              Selected: <strong className="text-[#006241]">{selectedSource}</strong>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {INCOME_SOURCES.map((source) => {
              const isSelected = selectedSource === source.label;
              const receivedAmount = receivedBySource[source.label] || 0;

              return (
                <button
                  key={source.id}
                  type="button"
                  onClick={() => setSelectedSource(source.label)}
                  className={`text-left rounded-2xl border p-5 transition flex flex-col justify-between ${
                    isSelected
                      ? "border-[#006241] bg-[#EBF7F0]/35 ring-1 ring-[#006241]"
                      : "border-gray-200 bg-white hover:border-gray-300"
                  }`}
                >
                  <div>
                    <p className="font-bold text-gray-900 leading-snug">{source.label}</p>
                    <p className="text-xs text-gray-500 mt-0.5">Source of income</p>
                  </div>

                  <div className="mt-5 pt-3 border-t border-gray-100 flex items-baseline justify-between gap-2">
                    <span className="text-lg font-bold text-gray-900">
                      {pesoShort(receivedAmount)}
                    </span>
                    <span className="text-xs text-gray-400">Received</span>
                  </div>
                </button>
              );
            })}
          </div>

          <form
            onSubmit={handleRecordIncome}
            className="mt-6 pt-5 border-t border-gray-100 grid grid-cols-1 md:grid-cols-12 gap-4 items-end"
          >
            <label className="block md:col-span-3 text-sm font-semibold text-gray-800">
              Source
              <select
                className={`${inputClass} mt-1.5 font-normal`}
                value={selectedSource}
                onChange={(e) => setSelectedSource(e.target.value)}
              >
                {INCOME_SOURCES.map((s) => (
                  <option key={s.id} value={s.label}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block md:col-span-3 text-sm font-semibold text-gray-800">
              Deposit to wallet
              <select
                className={`${inputClass} mt-1.5 font-normal`}
                value={incomeWalletId}
                onChange={(e) => setIncomeWalletId(e.target.value)}
              >
                {accounts.length === 0 ? (
                  <option value="">Cash (auto-created)</option>
                ) : (
                  accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.type})
                    </option>
                  ))
                )}
              </select>
            </label>

            <label className="block md:col-span-2 text-sm font-semibold text-gray-800">
              Amount (₱)
              <input
                type="number"
                step="any"
                min="0.01"
                required
                placeholder="0.00"
                className={`${inputClass} mt-1.5 font-normal`}
                value={incomeAmount}
                onChange={(e) => setIncomeAmount(e.target.value)}
              />
            </label>

            <label className="block md:col-span-2 text-sm font-semibold text-gray-800">
              Note (optional)
              <input
                type="text"
                placeholder="e.g., Weekly allowance"
                className={`${inputClass} mt-1.5 font-normal`}
                value={incomeNote}
                onChange={(e) => setIncomeNote(e.target.value)}
              />
            </label>

            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={recordingIncome || !userId}
                className="w-full bg-[#006241] hover:bg-[#004f34] disabled:opacity-60 text-white font-semibold py-2.5 px-4 rounded-xl text-sm transition"
              >
                {recordingIncome ? "Adding..." : "Add income"}
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}