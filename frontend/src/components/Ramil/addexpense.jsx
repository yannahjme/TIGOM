import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, getUserId, notifyDataChanged, onDataChanged, todayLocal } from "../../lib/api";
import {
  INCOME_CATEGORIES,
  SAVINGS_CATEGORY,
  loadCategories,
} from "../../lib/categories";
import {
  getBudgetProgress,
  getSpent,
  isInPeriod,
} from "../Pauline/dashboardCalc";
import { uuidv4 } from "../../utils/uuid";

const QUICK_AMOUNTS = [50, 100, 150, 300];

const peso = (n) => `₱${Number(n || 0).toLocaleString("en-PH")}`;

export default function AddEntry() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const userId = getUserId();

  // Expense categories come from the Categories page (plus Savings)
  const expenseCategories = useMemo(
    () => [
      ...loadCategories(userId).map((c) => ({ ...c, label: c.name, uuid: c.uuid || uuidv4() })),
      { id: "savings", uuid: uuidv4(), label: SAVINGS_CATEGORY, icon: "💵", limit: null },
    ],
    [userId]
  );
  const incomeCategories = useMemo(
    () =>
      INCOME_CATEGORIES.map((c) => ({
        ...c,
        uuid: c.uuid || uuidv4(),
        label: c.name,
        limit: null,
      })),
    []
  );

  const [entryType, setEntryType] = useState("expense"); // "expense" | "income"
  const [amount, setAmount] = useState("");
  const [selectedCategory, setSelectedCategory] = useState(expenseCategories[0].id);
  const [date, setDate] = useState(todayLocal());
  const [note, setNote] = useState("");
  const [accountId, setAccountId] = useState("");
  const [receiptFile, setReceiptFile] = useState(null);
  const [receiptPreview, setReceiptPreview] = useState("");

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", message: "" });

  // Wallets, recent entries and budget preferences all come from the backend,
  // so this page always agrees with the Dashboard and Settings.
  const [summary, setSummary] = useState({
    accounts: [],
    transactions: [],
    budget: { limit: 0, period: "weekly" },
    total_balance: 0,
  });

  const loadSummary = useCallback(async () => {
    if (!userId) return;
    try {
      setSummary(await api(`/api/dashboard/${userId}`));
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    }
  }, [userId]);

  useEffect(() => {
    loadSummary();
    return onDataChanged(loadSummary);
  }, [loadSummary]);

  const numericAmount = Number(amount) || 0;
  const categories = entryType === "expense" ? expenseCategories : incomeCategories;

  const activeCategoryObj =
    categories.find((cat) => cat.id === selectedCategory) || categories[0];

  const budgetProgress = getBudgetProgress(summary.transactions, summary.budget);
  const spentToday = getSpent(summary.transactions, "daily");
  const budgetDays = summary.budget.period === "monthly" ? 30 : 7;
  const dailyAllowance = Math.round((Number(summary.budget.limit) || 0) / budgetDays);
  const remainingToday = Math.max(0, dailyAllowance - spentToday);
  const periodLabel = summary.budget.period === "monthly" ? "Monthly" : "Weekly";

  // This month's spending in the chosen category, against its monthly limit
  const categorySpent = summary.transactions
    .filter(
      (t) =>
        t.type === "expense" &&
        t.category === activeCategoryObj?.label &&
        isInPeriod(t.date, "monthly")
    )
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);
  const categoryLimit = activeCategoryObj?.limit ?? null;
  const remainingCategoryLimit =
    categoryLimit === null
      ? null
      : Math.max(0, categoryLimit - categorySpent - numericAmount);

  const handleTypeSwitch = (type) => {
    setEntryType(type);
    setFeedback({ type: "", message: "" });
    setSelectedCategory(
      (type === "expense" ? expenseCategories : incomeCategories)[0].id
    );
  };

  const handleReceiptChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setReceiptFile(file);
    setReceiptPreview(URL.createObjectURL(file));
  };

  const handleSaveEntry = async (e) => {
    e.preventDefault();
    setFeedback({ type: "", message: "" });

    if (numericAmount <= 0) {
      setFeedback({
        type: "error",
        message: "Please enter an amount greater than ₱0.",
      });
      return;
    }

    if (!userId) {
      setFeedback({ type: "error", message: "Please log in first." });
      return;
    }

    setSaving(true);

    try {
      const clientUuid = uuidv4();
      await api("/api/transactions", {
        method: "POST",
        body: {
          uuid: clientUuid,
          user_id: userId,
          account_id: accountId ? Number(accountId) : null,
          type: entryType,
          amount: numericAmount,
          category: activeCategoryObj.label,
          date,
          note: note.trim(),
        },
      });

      setAmount("");
      setNote("");
      setReceiptFile(null);
      setReceiptPreview("");
      setFeedback({ type: "success", message: "Entry saved successfully!" });

      // Tell the Dashboard / sidebar to refresh their totals
      notifyDataChanged();
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      style={{ backgroundColor: "#eaf4fa", color: "#16487a" }}
      className="min-h-screen px-8 py-7"
    >
      <div className="max-w-6xl mx-auto">
        {/* Page Header */}
        <div className="mb-7">
          <h1
            style={{ color: "#0d2e4f" }}
            className="text-4xl font-bold"
          >
            Add expense or income
          </h1>
          <p
            style={{ color: "#486b8a" }}
            className="text-sm mt-1.5"
          >
            Enter the amount, category, and date. You can also upload a receipt
            photo as proof.
          </p>
        </div>

        {/* Main 2-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT FORM CARD */}
          <form
            onSubmit={handleSaveEntry}
            style={{
              backgroundColor: "#f5faff",
              borderColor: "#cce2f0",
              color: "#16487a",
            }}
            className="lg:col-span-8 border rounded-2xl p-6 shadow-xs"
          >
            {/* Expense / Income Segmented Toggle */}
            <div
              style={{ backgroundColor: "#e1eff8" }}
              className="grid grid-cols-2 p-1 rounded-full mb-6"
            >
              <button
                type="button"
                onClick={() => handleTypeSwitch("expense")}
                style={
                  entryType === "expense"
                    ? { backgroundColor: "#2fd3a0", color: "#0d2e4f" }
                    : { backgroundColor: "transparent", color: "#486b8a" }
                }
                className={`py-2.5 rounded-full text-sm font-semibold flex items-center justify-center gap-2 transition ${
                  entryType === "expense" ? "shadow-xs font-bold" : ""
                }`}
              >
                <span>↑</span>
                <span>Expense</span>
              </button>

              <button
                type="button"
                onClick={() => handleTypeSwitch("income")}
                style={
                  entryType === "income"
                    ? { backgroundColor: "#2fd3a0", color: "#0d2e4f" }
                    : { backgroundColor: "transparent", color: "#486b8a" }
                }
                className={`py-2.5 rounded-full text-sm font-semibold flex items-center justify-center gap-2 transition ${
                  entryType === "income" ? "shadow-xs font-bold" : ""
                }`}
              >
                <span>↓</span>
                <span>Income</span>
              </button>
            </div>

            {feedback.message && (
              <div
                style={
                  feedback.type === "error"
                    ? {
                        backgroundColor: "#fef2f2",
                        color: "#b91c1c",
                        borderColor: "#fecaca",
                      }
                    : {
                        backgroundColor: "#d6f7ec",
                        color: "#0d2e4f",
                        borderColor: "#9cebd2",
                      }
                }
                className="mb-5 px-4 py-3 rounded-xl text-sm font-medium border"
              >
                {feedback.message}
              </div>
            )}

            {/* Amount Input */}
            <div className="mb-6">
              <label
                style={{ color: "#0d2e4f" }}
                className="block text-sm font-semibold mb-2"
              >
                Amount
              </label>

              <div
                style={{
                  backgroundColor: "#e1eff8",
                  borderColor: "#cce2f0",
                }}
                className="flex items-center border rounded-2xl px-4 py-3.5 focus-within:ring-2 focus-within:ring-[#2fd3a0] focus-within:bg-[#f5faff] transition"
              >
                <span
                  style={{ color: "#486b8a" }}
                  className="text-2xl font-bold mr-2"
                >
                  ₱
                </span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  placeholder="0"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  style={{ color: "#0d2e4f" }}
                  className="w-full bg-transparent text-2xl font-bold outline-none"
                />
              </div>

              {/* Quick Amount Pills */}
              <div className="flex flex-wrap gap-2 mt-3">
                {QUICK_AMOUNTS.map((preset) => {
                  const isSelected = numericAmount === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setAmount(String(preset))}
                      style={
                        isSelected
                          ? {
                              backgroundColor: "#d6f7ec",
                              borderColor: "#2fd3a0",
                              color: "#0d2e4f",
                            }
                          : {
                              backgroundColor: "#f5faff",
                              borderColor: "#cce2f0",
                              color: "#16487a",
                            }
                      }
                      className="px-3.5 py-1 rounded-full text-xs font-semibold border transition"
                    >
                      ₱{preset}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Wallet */}
            <div className="mb-6">
              <label
                htmlFor="entry-wallet"
                style={{ color: "#0d2e4f" }}
                className="block text-sm font-semibold mb-2"
              >
                Wallet
              </label>
              <select
                id="entry-wallet"
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                style={{
                  backgroundColor: "#f5faff",
                  borderColor: "#cce2f0",
                  color: "#0d2e4f",
                }}
                className="w-full border rounded-xl px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#2fd3a0]"
              >
                <option value="">
                  {summary.accounts.length === 0
                    ? "Cash (created automatically)"
                    : `${summary.accounts[0].name} (default)`}
                </option>
                {summary.accounts.slice(1).map((a) => (
                  <option key={a.uuid ?? a.id} value={a.id}>
                    {a.name} · {peso(a.balance)}
                  </option>
                ))}
              </select>
            </div>

            {/* Category Selector */}
            <div className="mb-6">
              <label
                style={{ color: "#0d2e4f" }}
                className="block text-sm font-semibold mb-2.5"
              >
                Category
              </label>

              <div className="flex flex-wrap gap-2.5">
                {categories.map((cat) => {
                  const active = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.uuid ?? cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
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
                              color: "#16487a",
                            }
                      }
                      className={`px-4 py-2 rounded-full text-sm border flex items-center gap-2 transition ${
                        active ? "font-semibold" : "font-medium"
                      }`}
                    >
                      <span>{cat.icon}</span>
                      <span>{cat.label}</span>
                    </button>
                  );
                })}
              </div>

              {entryType === "expense" && categoryLimit !== null && (
                <p
                  style={{ color: "#486b8a" }}
                  className="text-xs mt-2.5"
                >
                  {activeCategoryObj.label} limit: {peso(categoryLimit)} / month
                  · {peso(remainingCategoryLimit)} remaining after this entry.
                </p>
              )}
            </div>

            {/* Date & Note Row */}
            <div
              style={{ borderColor: "#cce2f0" }}
              className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-6 border-b"
            >
              <div>
                <label
                  style={{ color: "#0d2e4f" }}
                  className="block text-sm font-semibold mb-2"
                >
                  Date
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  style={{
                    backgroundColor: "#f5faff",
                    borderColor: "#cce2f0",
                    color: "#0d2e4f",
                  }}
                  className="w-full border rounded-xl px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#2fd3a0]"
                />
              </div>

              <div>
                <label
                  style={{ color: "#0d2e4f" }}
                  className="block text-sm font-semibold mb-2"
                >
                  Note
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g., Lunch at the canteen"
                  style={{
                    backgroundColor: "#f5faff",
                    borderColor: "#cce2f0",
                    color: "#0d2e4f",
                  }}
                  className="w-full border rounded-xl px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#2fd3a0]"
                />
                <p
                  style={{ color: "#486b8a" }}
                  className="text-xs mt-1.5"
                >
                  Optional — so you remember where this went.
                </p>
              </div>
            </div>

            {/* Receipt Photo Upload */}
            <div className="pt-5 mb-6">
              <label
                style={{ color: "#0d2e4f" }}
                className="block text-sm font-semibold mb-2.5"
              >
                Receipt photo{" "}
                <span
                  style={{ color: "#486b8a" }}
                  className="font-normal"
                >
                  (optional)
                </span>
              </label>

              <div className="flex items-center gap-3.5">
                <div
                  style={{
                    backgroundColor: "#e1eff8",
                    borderColor: "#cce2f0",
                    color: "#16487a",
                  }}
                  className="w-16 h-16 rounded-2xl border flex items-center justify-center overflow-hidden text-xl shrink-0"
                >
                  {receiptPreview ? (
                    <img
                      src={receiptPreview}
                      alt="Receipt preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span>🧾</span>
                  )}
                </div>

                <div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleReceiptChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    style={{
                      backgroundColor: "#f5faff",
                      borderColor: "#cce2f0",
                      color: "#0d2e4f",
                    }}
                    className="px-4 py-2 rounded-xl border text-sm font-semibold flex items-center gap-2 transition"
                  >
                    <span>📷</span>
                    <span>{receiptFile ? "Change photo" : "Upload"}</span>
                  </button>
                  {receiptFile && (
                    <p
                      style={{ color: "#486b8a" }}
                      className="text-xs mt-1 truncate max-w-[220px]"
                    >
                      {receiptFile.name}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Submit & History Action Buttons */}
            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={saving}
                style={{
                  backgroundColor: "#2fd3a0",
                  color: "#0d2e4f",
                }}
                className="flex-1 disabled:opacity-60 font-bold py-3.5 rounded-xl text-sm flex items-center justify-center gap-2 transition"
              >
                <span>✓</span>
                <span>{saving ? "Saving..." : "Save entry"}</span>
              </button>

              <button
                type="button"
                onClick={() => navigate("/transactions")}
                style={{
                  backgroundColor: "#e1eff8",
                  borderColor: "#cce2f0",
                  color: "#0d2e4f",
                }}
                className="px-6 py-3.5 rounded-xl border text-sm font-semibold transition"
              >
                History
              </button>
            </div>
          </form>

          {/* RIGHT SUMMARY COLUMN */}
          <div className="lg:col-span-4 space-y-5">
            {/* Current Status Card */}
            <div
              style={{
                backgroundColor: "#f5faff",
                borderColor: "#cce2f0",
                color: "#16487a",
              }}
              className="border rounded-2xl p-5 shadow-xs"
            >
              <h2
                style={{ color: "#0d2e4f" }}
                className="text-base font-bold mb-4"
              >
                Current status
              </h2>

              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <span style={{ color: "#486b8a" }}>Total balance</span>
                  <span
                    style={{ color: "#0d2e4f" }}
                    className="font-bold"
                  >
                    {peso(summary.total_balance)}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span style={{ color: "#486b8a" }}>Spent today</span>
                  <span
                    style={{ color: "#0d2e4f" }}
                    className="font-bold"
                  >
                    {peso(spentToday)}
                  </span>
                </div>

                <div
                  style={{ borderColor: "#cce2f0" }}
                  className="flex items-center justify-between pb-3 border-b"
                >
                  <span style={{ color: "#486b8a" }}>Daily allowance</span>
                  <span
                    style={{ color: "#0d2e4f" }}
                    className="font-bold"
                  >
                    {peso(dailyAllowance)}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span
                    style={{ color: "#16487a" }}
                    className="font-medium"
                  >
                    Available today
                  </span>
                  <span
                    style={{ color: "#0d2e4f" }}
                    className="font-bold"
                  >
                    {peso(remainingToday)}
                  </span>
                </div>
              </div>
            </div>

            {/* Saving Tip Card */}
            <div
              style={{
                backgroundColor: "#f5faff",
                borderColor: "#cce2f0",
                color: "#16487a",
              }}
              className="border rounded-2xl p-5 shadow-xs"
            >
              <div className="flex items-center gap-2 mb-2">
                <span style={{ color: "#16487a" }}>💡</span>
                <h3
                  style={{ color: "#0d2e4f" }}
                  className="text-sm font-bold"
                >
                  Saving tip
                </h3>
              </div>

              <p
                style={{ color: "#486b8a" }}
                className="text-xs leading-relaxed mb-4"
              >
                Record your expenses right away while they are still fresh. It
                is easier to remember the exact amount and immediately assess if
                the purchase was worth it.
              </p>

              <div className="flex flex-wrap gap-2">
                <span
                  style={{
                    backgroundColor: "#d6f7ec",
                    color: "#0d2e4f",
                    borderColor: "#9cebd2",
                  }}
                  className="px-2.5 py-1 rounded-full text-xs font-semibold border"
                >
                  ● Food
                </span>
                <span
                  style={{
                    backgroundColor: "#e1eff8",
                    color: "#16487a",
                    borderColor: "#cce2f0",
                  }}
                  className="px-2.5 py-1 rounded-full text-xs font-semibold border"
                >
                  ● Transport
                </span>
                <span
                  style={{
                    backgroundColor: "#d6f7ec",
                    color: "#0d2e4f",
                    borderColor: "#9cebd2",
                  }}
                  className="px-2.5 py-1 rounded-full text-xs font-semibold border"
                >
                  ● Mobile Load
                </span>
              </div>
            </div>

            {/* Monthly Budget Card */}
            <div
              style={{
                backgroundColor: "#f5faff",
                borderColor: "#cce2f0",
                color: "#16487a",
              }}
              className="border rounded-2xl p-5 shadow-xs"
            >
              <p
                style={{ color: "#486b8a" }}
                className="uppercase tracking-wider text-[11px] font-bold"
              >
                {periodLabel} BUDGET
              </p>
              <p
                style={{ color: "#0d2e4f" }}
                className="text-2xl font-bold mt-1"
              >
                {peso(summary.budget.limit)}
              </p>
              <p
                style={{ color: "#486b8a" }}
                className="text-xs mt-1"
              >
                {peso(budgetProgress.used)} spent, {peso(budgetProgress.remaining)}{" "}
                remaining. Change it in Settings.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}