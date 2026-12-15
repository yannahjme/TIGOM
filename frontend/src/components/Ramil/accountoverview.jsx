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

  const inputStyle = {
    backgroundColor: "#f5faff",
    borderColor: "#cce2f0",
    color: "#0d2e4f",
  };

  const inputClass =
    "w-full border rounded-xl px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#2fd3a0]";

  return (
    <div
      style={{ backgroundColor: "#eaf4fa", color: "#16487a" }}
      className="min-h-screen px-8 py-7"
    >
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-7">
          <div>
            <p
              style={{ color: "#486b8a" }}
              className="uppercase tracking-[0.2em] text-xs font-semibold"
            >
              YOUR MONEY
            </p>
            <h1 style={{ color: "#0d2e4f" }} className="text-4xl font-bold mt-1">
              Account Overview
            </h1>
            <p style={{ color: "#486b8a" }} className="text-sm mt-1">
              Your wallets and starting balances. Together they make your total balance.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate("/dashboard")}
            style={{ backgroundColor: "#2fd3a0", color: "#0d2e4f" }}
            className="px-5 py-2.5 rounded-xl text-sm font-bold transition cursor-pointer"
          >
            Go to dashboard →
          </button>
        </div>

        {message.text && (
          <p
            role="status"
            style={
              message.error
                ? {
                    backgroundColor: "#fef2f2",
                    borderColor: "#fecaca",
                    color: "#b91c1c",
                  }
                : {
                    backgroundColor: "#d6f7ec",
                    borderColor: "#9cebd2",
                    color: "#0d2e4f",
                  }
            }
            className="mb-5 rounded-2xl border px-4 py-3 text-sm font-medium"
          >
            {message.text}
          </p>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section
            style={{
              backgroundColor: "#f5faff",
              borderColor: "#cce2f0",
              color: "#16487a",
            }}
            className="lg:col-span-7 border rounded-2xl p-6 shadow-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <p
                  style={{ color: "#486b8a" }}
                  className="uppercase text-[11px] font-bold tracking-wider"
                >
                  TOTAL BALANCE
                </p>
                <span
                  style={{ backgroundColor: "#d6f7ec", color: "#0d2e4f" }}
                  className="px-2.5 py-0.5 rounded-full text-xs font-semibold"
                >
                  {accounts.length} {accounts.length === 1 ? "account" : "accounts"}
                </span>
              </div>
            </div>
            <p style={{ color: "#0d2e4f" }} className="text-4xl font-bold mt-2">
              {peso(total)}
            </p>

            {loading ? (
              <p style={{ color: "#486b8a" }} className="text-sm mt-6">
                Loading wallets...
              </p>
            ) : accounts.length === 0 ? (
              <p style={{ color: "#486b8a" }} className="text-sm mt-6">
                No wallet yet. Add one on the right, or record income below and a Cash
                wallet is created for you.
              </p>
            ) : (
              <ul
                style={{ borderColor: "#cce2f0" }}
                className="mt-6 divide-y"
              >
                {accounts.map((a) => (
                  <li
                    key={a.id}
                    style={{ borderColor: "#cce2f0" }}
                    className="py-3.5 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <p style={{ color: "#0d2e4f" }} className="font-semibold truncate">
                        {a.name}
                      </p>
                      <p style={{ color: "#486b8a" }} className="text-xs">
                        {a.type}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span style={{ color: "#0d2e4f" }} className="font-bold">
                        {peso(a.balance)}
                      </span>
                      <button
                        type="button"
                        onClick={() => startEdit(a)}
                        style={{
                          backgroundColor: "#f5faff",
                          borderColor: "#cce2f0",
                          color: "#0d2e4f",
                        }}
                        className="px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(a)}
                        style={{
                          backgroundColor: "#f5faff",
                          borderColor: "#cce2f0",
                          color: "#16487a",
                        }}
                        className="px-3 py-1.5 rounded-lg border text-xs font-semibold hover:bg-[#fef2f2] hover:text-[#b91c1c] cursor-pointer"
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
            style={{
              backgroundColor: "#f5faff",
              borderColor: "#cce2f0",
              color: "#16487a",
            }}
            className="lg:col-span-5 border rounded-2xl p-6 shadow-xs space-y-4"
          >
            <h2 style={{ color: "#0d2e4f" }} className="text-xl font-bold">
              {editingId ? "Edit wallet" : "Add a wallet"}
            </h2>

            <label
              style={{ color: "#0d2e4f" }}
              className="block text-sm font-semibold"
            >
              Name
              <input
                required
                style={inputStyle}
                className={`${inputClass} mt-1.5 font-normal`}
                placeholder="e.g., GCash"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </label>

            <label
              style={{ color: "#0d2e4f" }}
              className="block text-sm font-semibold"
            >
              Type
              <select
                style={inputStyle}
                className={`${inputClass} mt-1.5 font-normal`}
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
              >
                {ACCOUNT_TYPES.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>

            <label
              style={{ color: "#0d2e4f" }}
              className="block text-sm font-semibold"
            >
              {editingId ? "Balance (₱)" : "Starting balance (₱)"}
              <input
                type="number"
                step="any"
                style={inputStyle}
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
                style={{ backgroundColor: "#2fd3a0", color: "#0d2e4f" }}
                className="flex-1 disabled:opacity-60 font-bold py-3 rounded-xl text-sm cursor-pointer"
              >
                {saving ? "Saving..." : editingId ? "Save changes" : "Add wallet"}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={reset}
                  style={{
                    backgroundColor: "#e1eff8",
                    borderColor: "#cce2f0",
                    color: "#0d2e4f",
                  }}
                  className="px-5 py-3 rounded-xl border text-sm font-semibold cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Income Selection Section */}
        <section
          style={{
            backgroundColor: "#f5faff",
            borderColor: "#cce2f0",
            color: "#16487a",
          }}
          className="mt-6 border rounded-2xl p-6 shadow-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
            <div>
              <h2 style={{ color: "#0d2e4f" }} className="text-xl font-bold">
                Income
              </h2>
              <p style={{ color: "#486b8a" }} className="text-sm">
                Select a source of income to log money into your wallet.
              </p>
            </div>
            <span style={{ color: "#486b8a" }} className="text-xs font-medium">
              Selected: <strong style={{ color: "#0d2e4f" }}>{selectedSource}</strong>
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
                  style={
                    isSelected
                      ? {
                          backgroundColor: "#d6f7ec",
                          borderColor: "#2fd3a0",
                        }
                      : {
                          backgroundColor: "#f5faff",
                          borderColor: "#cce2f0",
                        }
                  }
                  className={`text-left rounded-2xl border p-5 transition flex flex-col justify-between cursor-pointer ${
                    isSelected ? "ring-1 ring-[#2fd3a0]" : ""
                  }`}
                >
                  <div>
                    <p style={{ color: "#0d2e4f" }} className="font-bold leading-snug">
                      {source.label}
                    </p>
                    <p style={{ color: "#486b8a" }} className="text-xs mt-0.5">
                      Source of income
                    </p>
                  </div>

                  <div
                    style={{ borderColor: "#cce2f0" }}
                    className="mt-5 pt-3 border-t flex items-baseline justify-between gap-2"
                  >
                    <span style={{ color: "#0d2e4f" }} className="text-lg font-bold">
                      {pesoShort(receivedAmount)}
                    </span>
                    <span style={{ color: "#486b8a" }} className="text-xs">
                      Received
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          <form
            onSubmit={handleRecordIncome}
            style={{ borderColor: "#cce2f0" }}
            className="mt-6 pt-5 border-t grid grid-cols-1 md:grid-cols-12 gap-4 items-end"
          >
            <label
              style={{ color: "#0d2e4f" }}
              className="block md:col-span-3 text-sm font-semibold"
            >
              Source
              <select
                style={inputStyle}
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

            <label
              style={{ color: "#0d2e4f" }}
              className="block md:col-span-3 text-sm font-semibold"
            >
              Deposit to wallet
              <select
                style={inputStyle}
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

            <label
              style={{ color: "#0d2e4f" }}
              className="block md:col-span-2 text-sm font-semibold"
            >
              Amount (₱)
              <input
                type="number"
                step="any"
                min="0.01"
                required
                placeholder="0.00"
                style={inputStyle}
                className={`${inputClass} mt-1.5 font-normal`}
                value={incomeAmount}
                onChange={(e) => setIncomeAmount(e.target.value)}
              />
            </label>

            <label
              style={{ color: "#0d2e4f" }}
              className="block md:col-span-2 text-sm font-semibold"
            >
              Note (optional)
              <input
                type="text"
                placeholder="e.g., Weekly allowance"
                style={inputStyle}
                className={`${inputClass} mt-1.5 font-normal`}
                value={incomeNote}
                onChange={(e) => setIncomeNote(e.target.value)}
              />
            </label>

            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={recordingIncome || !userId}
                style={{ backgroundColor: "#2fd3a0", color: "#0d2e4f" }}
                className="w-full disabled:opacity-60 font-bold py-2.5 px-4 rounded-xl text-sm transition cursor-pointer"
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