import React, { useEffect, useState } from "react";

const API_URL = "http://localhost:3001";

const INITIAL_DEBTS = [
  {
    id: 1,
    direction: "owed_to_you", // "owed_to_you" ("Owed to you") | "you_owe" ("You owe")
    person: "Ate Joy",
    note: "Loan for the project",
    amount: 500,
    paid: false,
  },
  {
    id: 2,
    direction: "owed_to_you",
    person: "Migs",
    note: "Share for food trip",
    amount: 250,
    paid: false,
  },
  {
    id: 3,
    direction: "you_owe",
    person: "Canteen Ate",
    note: "Lunch tab",
    amount: 120,
    paid: false,
  },
  {
    id: 4,
    direction: "you_owe",
    person: "Kuya Driver",
    note: "Fare from yesterday",
    amount: 80,
    paid: false,
  },
];

export default function DebtTracker() {
  const [debts, setDebts] = useState(INITIAL_DEBTS);
  const [showModal, setShowModal] = useState(false);
  const [direction, setDirection] = useState("owed_to_you");
  const [person, setPerson] = useState("");
  const [note, setNote] = useState("");
  const [amount, setAmount] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const token =
      localStorage.getItem("tigomToken") || sessionStorage.getItem("tigomToken");
    if (!token) return;

    fetch(`${API_URL}/api/debts`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (Array.isArray(data?.debts) && data.debts.length > 0) {
          setDebts(data.debts);
        }
      })
      .catch(() => {
        // Keep initial/local state if endpoint is offline
      });
  }, []);

  const activeDebts = debts.filter((d) => !d.paid);
  const owedToYouList = activeDebts.filter((d) => d.direction === "owed_to_you");
  const youOweList = activeDebts.filter((d) => d.direction === "you_owe");

  const totalOwedToYou = owedToYouList.reduce(
    (sum, item) => sum + Number(item.amount || 0),
    0
  );
  const totalYouOwe = youOweList.reduce(
    (sum, item) => sum + Number(item.amount || 0),
    0
  );
  const netPosition = totalOwedToYou - totalYouOwe;
  const paidCount = debts.filter((d) => d.paid).length;

  const openModalFor = (dir) => {
    setDirection(dir);
    setPerson("");
    setNote("");
    setAmount("");
    setShowModal(true);
  };

  const handleAddDebt = async (e) => {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!person.trim() || !numericAmount || numericAmount <= 0) return;

    setSaving(true);

    const newItem = {
      id: Date.now(),
      direction,
      person: person.trim(),
      note: note.trim() || (direction === "owed_to_you" ? "Borrowed money" : "Balance to pay"),
      amount: numericAmount,
      paid: false,
    };

    try {
      const token =
        localStorage.getItem("tigomToken") || sessionStorage.getItem("tigomToken");

      await fetch(`${API_URL}/api/debts`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(newItem),
      }).catch(() => null);

      setDebts((prev) => [newItem, ...prev]);
      setShowModal(false);
    } finally {
      setSaving(false);
    }
  };

  const handleMarkPaid = (id) => {
    setDebts((prev) =>
      prev.map((item) => (item.id === id ? { ...item, paid: true } : item))
    );
  };

  const handleDelete = (id) => {
    setDebts((prev) => prev.filter((item) => item.id !== id));
  };

  const getInitial = (name) => (name || "?").trim().charAt(0).toUpperCase();

  return (
    <div className="min-h-screen bg-[#F7F8F5] text-gray-900 px-8 py-7">
      <div className="max-w-6xl mx-auto">
        {/* Top Page Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
          <div>
            <p className="uppercase tracking-[0.2em] text-xs font-semibold text-gray-500">
              DEBT TRACKER
            </p>
            <h1 className="text-4xl font-bold text-gray-900 mt-1">
              Who owes you, and who you owe
            </h1>
            <p className="text-sm text-gray-500 mt-1.5">
              Log loans and IOUs so nothing is forgotten. One tap once it&apos;s
              paid.
            </p>
          </div>

          <button
            type="button"
            onClick={() => openModalFor("owed_to_you")}
            className="px-5 py-3 rounded-xl bg-[#006241] hover:bg-[#004f34] text-white text-sm font-semibold transition flex items-center gap-2 shrink-0"
          >
            <span>+</span>
            <span>New debt</span>
          </button>
        </div>

        {/* Net Position Banner */}
        <div className="bg-white border border-gray-200/80 rounded-2xl p-6 mb-6 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="uppercase tracking-[0.18em] text-xs font-semibold text-gray-400">
                NET POSITION
              </p>
              <p className="text-3xl font-bold text-gray-900 mt-1.5">
                {netPosition < 0 ? "-" : ""}₱
                {Math.abs(netPosition).toLocaleString()}
              </p>
              <p className="text-sm text-gray-500 mt-1">
                {netPosition > 0
                  ? "Others owe you more than you owe."
                  : netPosition < 0
                    ? "You owe more than others owe you."
                    : "Your owed and owing balances are even."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <span className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#EBF7F0] text-[#006241]">
                ↓ Owed to you: ₱{totalOwedToYou.toLocaleString()}
              </span>
              <span className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-800">
                ↑ You owe: ₱{totalYouOwe.toLocaleString()}
              </span>
              <span className="px-3.5 py-1.5 rounded-full text-xs font-medium bg-[#F3F4F1] text-gray-600">
                Paid: {paidCount}
              </span>
            </div>
          </div>
        </div>

        {/* Two Columns: Owed to you & You owe */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* LEFT CARD: OWED TO YOU */}
          <div className="bg-white border border-gray-200/80 rounded-2xl p-6 shadow-2xs">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  Owed to you
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  This is money others need to pay you back.
                </p>
              </div>

              <button
                type="button"
                onClick={() => openModalFor("owed_to_you")}
                className="px-3.5 py-1.5 rounded-xl bg-[#EBF7F0] hover:bg-[#dcf2e6] text-[#006241] text-xs font-semibold transition shrink-0"
              >
                + Add
              </button>
            </div>

            <p className="text-2xl font-bold text-[#006241] mt-4 mb-4">
              ₱{totalOwedToYou.toLocaleString()}
            </p>

            <div className="divide-y divide-gray-100">
              {owedToYouList.length === 0 ? (
                <p className="py-6 text-sm text-gray-400 text-center">
                  No active receivables right now.
                </p>
              ) : (
                owedToYouList.map((item) => (
                  <div
                    key={item.id}
                    className="py-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-[#EBF7F0] text-[#006241] font-semibold text-sm flex items-center justify-center shrink-0">
                        {getInitial(item.person)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-gray-900 truncate">
                          {item.person}
                        </p>
                        <p className="text-xs text-gray-400 truncate">
                          {item.note}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-sm font-bold text-gray-900">
                        ₱{Number(item.amount).toLocaleString()}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleMarkPaid(item.id)}
                        title="Mark as paid"
                        className="text-gray-400 hover:text-[#006241] text-sm transition"
                      >
                        ✓
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        title="Delete"
                        className="text-gray-400 hover:text-red-600 text-sm transition"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* RIGHT CARD: YOU OWE */}
          <div className="bg-white border border-gray-200/80 rounded-2xl p-6 shadow-2xs">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-gray-900">You owe</h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  This is what you need to pay back.
                </p>
              </div>

              <button
                type="button"
                onClick={() => openModalFor("you_owe")}
                className="px-3.5 py-1.5 rounded-xl bg-[#EBF7F0] hover:bg-[#dcf2e6] text-[#006241] text-xs font-semibold transition shrink-0"
              >
                + Add
              </button>
            </div>

            <p className="text-2xl font-bold text-orange-600 mt-4 mb-4">
              ₱{totalYouOwe.toLocaleString()}
            </p>

            <div className="divide-y divide-gray-100">
              {youOweList.length === 0 ? (
                <p className="py-6 text-sm text-gray-400 text-center">
                  No active debts to pay right now.
                </p>
              ) : (
                youOweList.map((item) => (
                  <div
                    key={item.id}
                    className="py-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-orange-50 text-orange-600 font-semibold text-sm flex items-center justify-center shrink-0">
                        {getInitial(item.person)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-gray-900 truncate">
                          {item.person}
                        </p>
                        <p className="text-xs text-gray-400 truncate">
                          {item.note}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-sm font-bold text-gray-900">
                        ₱{Number(item.amount).toLocaleString()}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleMarkPaid(item.id)}
                        title="Mark as paid"
                        className="text-gray-400 hover:text-[#006241] text-sm transition"
                      >
                        ✓
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        title="Delete"
                        className="text-gray-400 hover:text-red-600 text-sm transition"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Add Debt Modal */}
        {showModal && (
          <div className="fixed inset-0 bg-black/30 flex items-center justify-center p-4 z-50">
            <form
              onSubmit={handleAddDebt}
              className="bg-white border border-gray-200 rounded-2xl p-6 w-full max-w-md shadow-lg"
            >
              <h3 className="text-xl font-bold text-gray-900">New debt</h3>
              <p className="text-xs text-gray-500 mt-1 mb-4">
                Add someone who owes you or someone you owe.
              </p>

              <div className="grid grid-cols-2 gap-2 bg-[#F2F3EF] p-1 rounded-xl mb-4">
                <button
                  type="button"
                  onClick={() => setDirection("owed_to_you")}
                  className={`py-2 rounded-lg text-xs font-semibold transition ${
                    direction === "owed_to_you"
                      ? "bg-white text-gray-900 shadow-2xs"
                      : "text-gray-500"
                  }`}
                >
                  Owed to you
                </button>
                <button
                  type="button"
                  onClick={() => setDirection("you_owe")}
                  className={`py-2 rounded-lg text-xs font-semibold transition ${
                    direction === "you_owe"
                      ? "bg-white text-gray-900 shadow-2xs"
                      : "text-gray-500"
                  }`}
                >
                  You owe
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Person / Place
                  </label>
                  <input
                    type="text"
                    required
                    value={person}
                    onChange={(e) => setPerson(e.target.value)}
                    placeholder="e.g., Ate Joy or Canteen Ate"
                    className="w-full border border-gray-300 rounded-xl px-3.5 py-2 text-sm outline-none focus:ring-2 focus:ring-[#006241]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Amount (₱)
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0"
                    className="w-full border border-gray-300 rounded-xl px-3.5 py-2 text-sm outline-none focus:ring-2 focus:ring-[#006241]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Note (optional)
                  </label>
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="e.g., Share for food trip"
                    className="w-full border border-gray-300 rounded-xl px-3.5 py-2 text-sm outline-none focus:ring-2 focus:ring-[#006241]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 mt-6">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-xl bg-[#006241] hover:bg-[#004f34] text-xs font-semibold text-white"
                >
                  {saving ? "Saving..." : "Save debt"}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}