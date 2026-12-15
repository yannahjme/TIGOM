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

const QUICK_AMOUNTS = [50, 100, 150, 300];

const peso = (n) => `₱${Number(n || 0).toLocaleString("en-PH")}`;

export default function AddEntry() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const userId = getUserId();

  // Expense categories come from the Categories page (plus Savings)
  const expenseCategories = useMemo(
    () => [
      ...loadCategories(userId).map((c) => ({ ...c, label: c.name })),
      { id: "savings", label: SAVINGS_CATEGORY, icon: "💵", limit: null },
    ],
    [userId]
  );
  const incomeCategories = INCOME_CATEGORIES.map((c) => ({
    ...c,
    label: c.name,
    limit: null,
  }));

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
<<<<<<< HEAD
      // [Dashboard/Transactions integration] Read logged-in user ID from tigomUser
      const rawUser =
        localStorage.getItem("tigomUser") ||
        sessionStorage.getItem("tigomUser");
      const storedUser = rawUser ? JSON.parse(rawUser) : null;
      const userId = storedUser?.id || storedUser?.user_id;

      if (!userId) {
        setFeedback({
          type: "error",
          message: "Please log in to save an entry.",
        });
        return;
      }

      const token =
        localStorage.getItem("tigomToken") ||
        sessionStorage.getItem("tigomToken");

      const payload = {
        // [Dashboard/Transactions integration] Send user_id and title expected by /api/transactions
        user_id: userId,
        type: entryType,
        title: note.trim() || activeCategoryObj.label,
        amount: numericAmount,
        category: activeCategoryObj.label,
        date,
        note: note.trim(),
        hasReceipt: Boolean(receiptFile),
      };

      // [Dashboard/Transactions integration] Check res.ok so backend errors aren't ignored
      const res = await fetch(`${API_URL}/api/transactions`, {
=======
      await api("/api/transactions", {
>>>>>>> 5f00702 (Integrate backend routes, transactions, and frontend modules)
        method: "POST",
        body: {
          user_id: userId,
          account_id: accountId ? Number(accountId) : null,
          type: entryType,
          amount: numericAmount,
          category: activeCategoryObj.label,
          date,
          note: note.trim(),
        },
<<<<<<< HEAD
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        setFeedback({
          type: "error",
          message:
            errData.message || "Could not save entry. Is the backend running?",
        });
        return;
      }

      // Update local UI totals immediately
      if (entryType === "expense") {
        setRemainingBalance((prev) => Math.max(0, prev - numericAmount));
        setSpentToday((prev) => prev + numericAmount);
        setMonthlySpent((prev) => prev + numericAmount);
      } else {
        setRemainingBalance((prev) => prev + numericAmount);
      }

=======
      });

>>>>>>> 5f00702 (Integrate backend routes, transactions, and frontend modules)
      setAmount("");
      setNote("");
      setReceiptFile(null);
      setReceiptPreview("");
<<<<<<< HEAD
      setFeedback({
        type: "success",
        message: "Entry saved successfully!",
      });
    } catch {
      setFeedback({
        type: "error",
        message: "Cannot reach the backend server. Make sure it is running on port 3001.",
      });
=======
      setFeedback({ type: "success", message: "Entry saved successfully!" });

      // Tell the Dashboard / sidebar to refresh their totals
      notifyDataChanged();
    } catch (err) {
      setFeedback({ type: "error", message: err.message });
>>>>>>> 5f00702 (Integrate backend routes, transactions, and frontend modules)
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F8F5] text-gray-900 px-8 py-7">
      <div className="max-w-6xl mx-auto">
        {/* Page Header */}
        <div className="mb-7">
          <h1 className="text-4xl font-bold text-gray-900">
            Add expense or income
          </h1>
          <p className="text-sm text-gray-500 mt-1.5">
            Enter the amount, category, and date. You can also upload a receipt
            photo as proof.
          </p>
        </div>

        {/* Main 2-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT FORM CARD */}
          <form
            onSubmit={handleSaveEntry}
            className="lg:col-span-8 bg-white border border-gray-200/80 rounded-2xl p-6 shadow-2xs"
          >
            {/* Expense / Income Segmented Toggle */}
            <div className="grid grid-cols-2 bg-[#F2F3EF] p-1 rounded-full mb-6">
              <button
                type="button"
                onClick={() => handleTypeSwitch("expense")}
                className={`py-2.5 rounded-full text-sm font-semibold flex items-center justify-center gap-2 transition ${
                  entryType === "expense"
                    ? "bg-white text-gray-900 shadow-xs"
                    : "text-gray-500 hover:text-gray-800"
                }`}
              >
                <span>↑</span>
                <span>Expense</span>
              </button>

              <button
                type="button"
                onClick={() => handleTypeSwitch("income")}
                className={`py-2.5 rounded-full text-sm font-semibold flex items-center justify-center gap-2 transition ${
                  entryType === "income"
                    ? "bg-white text-gray-900 shadow-xs"
                    : "text-gray-500 hover:text-gray-800"
                }`}
              >
                <span>↓</span>
                <span>Income</span>
              </button>
            </div>

            {feedback.message && (
              <div
                className={`mb-5 px-4 py-3 rounded-xl text-sm font-medium ${
                  feedback.type === "error"
                    ? "bg-red-50 text-red-700 border border-red-200"
                    : "bg-emerald-50 text-[#006241] border border-emerald-200"
                }`}
              >
                {feedback.message}
              </div>
            )}

            {/* Amount Input */}
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-800 mb-2">
                Amount
              </label>

              <div className="flex items-center bg-[#F4F5F2] border border-gray-200 rounded-2xl px-4 py-3.5 focus-within:ring-2 focus-within:ring-[#006241] focus-within:bg-white transition">
                <span className="text-2xl font-bold text-gray-400 mr-2">₱</span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  placeholder="0"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full bg-transparent text-2xl font-bold text-gray-900 placeholder-gray-400 outline-none"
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
                      className={`px-3.5 py-1 rounded-full text-xs font-semibold border transition ${
                        isSelected
                          ? "bg-[#EBF7F0] border-[#006241] text-[#006241]"
                          : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
                      }`}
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
                className="block text-sm font-semibold text-gray-800 mb-2"
              >
                Wallet
              </label>
              <select
                id="entry-wallet"
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm text-gray-800 outline-none focus:ring-2 focus:ring-[#006241]"
              >
                <option value="">
                  {summary.accounts.length === 0
                    ? "Cash (created automatically)"
                    : `${summary.accounts[0].name} (default)`}
                </option>
                {summary.accounts.slice(1).map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} · {peso(a.balance)}
                  </option>
                ))}
              </select>
            </div>

            {/* Category Selector */}
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-800 mb-2.5">
                Category
              </label>

              <div className="flex flex-wrap gap-2.5">
                {categories.map((cat) => {
                  const active = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`px-4 py-2 rounded-full text-sm font-medium border flex items-center gap-2 transition ${
                        active
                          ? "bg-[#EBF7F0] border-[#006241] text-[#006241] font-semibold"
                          : "bg-white border-gray-200 text-gray-700 hover:bg-gray-50"
                      }`}
                    >
                      <span>{cat.icon}</span>
                      <span>{cat.label}</span>
                    </button>
                  );
                })}
              </div>

              {entryType === "expense" && categoryLimit !== null && (
                <p className="text-xs text-gray-500 mt-2.5">
                  {activeCategoryObj.label} limit: {peso(categoryLimit)} / month
                  · {peso(remainingCategoryLimit)} remaining after this entry.
                </p>
              )}
            </div>

            {/* Date & Note Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-6 border-b border-gray-100">
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-2">
                  Date
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm text-gray-800 outline-none focus:ring-2 focus:ring-[#006241]"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-2">
                  Note
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g., Lunch at the canteen"
                  className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm text-gray-800 placeholder-gray-400 outline-none focus:ring-2 focus:ring-[#006241]"
                />
                <p className="text-xs text-gray-400 mt-1.5">
                  Optional — so you remember where this went.
                </p>
              </div>
            </div>

            {/* Receipt Photo Upload */}
            <div className="pt-5 mb-6">
              <label className="block text-sm font-semibold text-gray-800 mb-2.5">
                Receipt photo{" "}
                <span className="font-normal text-gray-400">(optional)</span>
              </label>

              <div className="flex items-center gap-3.5">
                <div className="w-16 h-16 rounded-2xl bg-[#F4F5F2] border border-gray-200 flex items-center justify-center overflow-hidden text-gray-400 text-xl shrink-0">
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
                    className="px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-sm font-semibold text-gray-800 flex items-center gap-2 transition"
                  >
                    <span>📷</span>
                    <span>{receiptFile ? "Change photo" : "Upload"}</span>
                  </button>
                  {receiptFile && (
                    <p className="text-xs text-gray-500 mt-1 truncate max-w-[220px]">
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
                className="flex-1 bg-[#006241] hover:bg-[#004f34] disabled:opacity-60 text-white font-semibold py-3.5 rounded-xl text-sm flex items-center justify-center gap-2 transition"
              >
                <span>✓</span>
                <span>{saving ? "Saving..." : "Save entry"}</span>
              </button>

              {/* [Dashboard/Transactions integration] Route History button to /transactions (Cj's page) */}
              <button
                type="button"
                onClick={() => navigate("/transactions")}
                className="px-6 py-3.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-sm font-semibold text-gray-800 transition"
              >
                History
              </button>
            </div>
          </form>

          {/* RIGHT SUMMARY COLUMN */}
          <div className="lg:col-span-4 space-y-5">
            {/* Current Status Card */}
            <div className="bg-white border border-gray-200/80 rounded-2xl p-5 shadow-2xs">
              <h2 className="text-base font-bold text-gray-900 mb-4">
                Current status
              </h2>

              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Total balance</span>
                  <span className="font-bold text-gray-900">
                    {peso(summary.total_balance)}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Spent today</span>
                  <span className="font-bold text-gray-900">
                    {peso(spentToday)}
                  </span>
                </div>

                <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                  <span className="text-gray-500">Daily allowance</span>
                  <span className="font-bold text-[#006241]">
                    {peso(dailyAllowance)}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-gray-600 font-medium">
                    Available today
                  </span>
                  <span className="font-bold text-gray-900">
                    {peso(remainingToday)}
                  </span>
                </div>
              </div>
            </div>

            {/* Saving Tip Card */}
            <div className="bg-white border border-gray-200/80 rounded-2xl p-5 shadow-2xs">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-[#006241]">💡</span>
                <h3 className="text-sm font-bold text-gray-900">Saving tip</h3>
              </div>

              <p className="text-xs text-gray-500 leading-relaxed mb-4">
                Record your expenses right away while they are still fresh. It
                is easier to remember the exact amount and immediately assess if
                the purchase was worth it.
              </p>

              <div className="flex flex-wrap gap-2">
                <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200">
                  ● Food
                </span>
                <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-teal-50 text-teal-800 border border-teal-200">
                  ● Transport
                </span>
                <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-orange-50 text-orange-800 border border-orange-200">
                  ● Mobile Load
                </span>
              </div>
            </div>

            {/* Monthly Budget Card */}
            <div className="bg-white border border-gray-200/80 rounded-2xl p-5 shadow-2xs">
              <p className="uppercase tracking-wider text-[11px] font-semibold text-gray-400">
                {periodLabel} BUDGET
              </p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {peso(summary.budget.limit)}
              </p>
              <p className="text-xs text-gray-500 mt-1">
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