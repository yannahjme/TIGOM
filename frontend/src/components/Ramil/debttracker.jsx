import React, { useEffect, useState } from "react";
import { api, getUserId } from "../../lib/api";
import { uuidv4 } from "../../utils/uuid";

export default function DebtTracker() {
  const [debts, setDebts] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [direction, setDirection] = useState("owed_to_you");
  const [person, setPerson] = useState("");
  const [note, setNote] = useState("");
  const [amount, setAmount] = useState("");
  const [saving, setSaving] = useState(false);

  const userId = getUserId();
  const [error, setError] = useState("");

  useEffect(() => {
    if (!userId) return;
    api(`/api/debts/${userId}`)
      .then((data) => setDebts(data.debts || []))
      .catch((err) => setError(err.message));
  }, [userId]);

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

    if (!userId) {
      setError("Please log in first.");
      return;
    }

    setSaving(true);
    try {
      const clientUuid = uuidv4();
      const saved = await api("/api/debts", {
        method: "POST",
        body: {
          uuid: clientUuid,
          user_id: userId,
          direction,
          person: person.trim(),
          note:
            note.trim() ||
            (direction === "owed_to_you" ? "Borrowed money" : "Balance to pay"),
          amount: numericAmount,
        },
      });
      const entry = {
        ...saved,
        uuid: saved?.uuid || clientUuid,
      };
      setDebts((prev) => [entry, ...prev]);
      setShowModal(false);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleMarkPaid = async (id) => {
    try {
      await api(`/api/debts/${id}`, { method: "PUT", body: { paid: true } });
      setDebts((prev) =>
        prev.map((item) => (item.id === id ? { ...item, paid: true } : item))
      );
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api(`/api/debts/${id}`, { method: "DELETE" });
      setDebts((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setError(err.message);
    }
  };

  const getInitial = (name) => (name || "?").trim().charAt(0).toUpperCase();

  const modalInputStyle = {
    backgroundColor: "#f5faff",
    borderColor: "#cce2f0",
    color: "#0d2e4f",
  };

  return (
    <div
      style={{ backgroundColor: "#eaf4fa", color: "#16487a" }}
      className="min-h-screen px-8 py-7"
    >
      <div className="max-w-6xl mx-auto">
        {/* Top Page Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
          <div>
            <p
              style={{ color: "#486b8a" }}
              className="uppercase tracking-[0.2em] text-xs font-semibold"
            >
              DEBT TRACKER
            </p>
            <h1 style={{ color: "#0d2e4f" }} className="text-4xl font-bold mt-1">
              Who owes you, and who you owe
            </h1>
            <p style={{ color: "#486b8a" }} className="text-sm mt-1.5">
              Log loans and IOUs so nothing is forgotten. One tap once it&apos;s
              paid.
            </p>
          </div>

          <button
            type="button"
            onClick={() => openModalFor("owed_to_you")}
            style={{ backgroundColor: "#2fd3a0", color: "#0d2e4f" }}
            className="px-5 py-3 rounded-xl text-sm font-bold transition flex items-center gap-2 shrink-0 cursor-pointer"
          >
            <span>+</span>
            <span>New debt</span>
          </button>
        </div>

        {error && (
          <p
            role="alert"
            style={{
              backgroundColor: "#fef2f2",
              borderColor: "#fecaca",
              color: "#b91c1c",
            }}
            className="mb-5 rounded-2xl border px-4 py-3 text-sm font-medium"
          >
            {error}
          </p>
        )}

        {/* Net Position Banner */}
        <div
          style={{
            backgroundColor: "#f5faff",
            borderColor: "#cce2f0",
            color: "#16487a",
          }}
          className="border rounded-2xl p-6 mb-6 shadow-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p
                style={{ color: "#486b8a" }}
                className="uppercase tracking-[0.18em] text-xs font-bold"
              >
                NET POSITION
              </p>
              <p style={{ color: "#0d2e4f" }} className="text-3xl font-bold mt-1.5">
                {netPosition < 0 ? "-" : ""}₱
                {Math.abs(netPosition).toLocaleString()}
              </p>
              <p style={{ color: "#486b8a" }} className="text-sm mt-1">
                {netPosition > 0
                  ? "Others owe you more than you owe."
                  : netPosition < 0
                    ? "You owe more than others owe you."
                    : "Your owed and owing balances are even."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <span
                style={{ backgroundColor: "#d6f7ec", color: "#0d2e4f" }}
                className="px-3.5 py-1.5 rounded-full text-xs font-semibold"
              >
                ↓ Owed to you: ₱{totalOwedToYou.toLocaleString()}
              </span>
              <span
                style={{
                  backgroundColor: "#e1eff8",
                  color: "#16487a",
                  borderColor: "#cce2f0",
                }}
                className="px-3.5 py-1.5 rounded-full text-xs font-semibold border"
              >
                ↑ You owe: ₱{totalYouOwe.toLocaleString()}
              </span>
              <span
                style={{ backgroundColor: "#e1eff8", color: "#486b8a" }}
                className="px-3.5 py-1.5 rounded-full text-xs font-medium"
              >
                Paid: {paidCount}
              </span>
            </div>
          </div>
        </div>

        {/* Two Columns: Owed to you & You owe */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* LEFT CARD: OWED TO YOU */}
          <div
            style={{
              backgroundColor: "#f5faff",
              borderColor: "#cce2f0",
              color: "#16487a",
            }}
            className="border rounded-2xl p-6 shadow-xs"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 style={{ color: "#0d2e4f" }} className="text-lg font-bold">
                  Owed to you
                </h2>
                <p style={{ color: "#486b8a" }} className="text-xs mt-0.5">
                  This is money others need to pay you back.
                </p>
              </div>

              <button
                type="button"
                onClick={() => openModalFor("owed_to_you")}
                style={{ backgroundColor: "#d6f7ec", color: "#0d2e4f" }}
                className="px-3.5 py-1.5 rounded-xl text-xs font-semibold transition shrink-0 cursor-pointer"
              >
                + Add
              </button>
            </div>

            <p style={{ color: "#0d2e4f" }} className="text-2xl font-bold mt-4 mb-4">
              ₱{totalOwedToYou.toLocaleString()}
            </p>

            <div style={{ borderColor: "#cce2f0" }} className="divide-y">
              {owedToYouList.length === 0 ? (
                <p
                  style={{ color: "#486b8a" }}
                  className="py-6 text-sm text-center"
                >
                  No active receivables right now.
                </p>
              ) : (
                owedToYouList.map((item) => (
                  <div
                    key={item.uuid ?? item.id}
                    style={{ borderColor: "#cce2f0" }}
                    className="py-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        style={{ backgroundColor: "#d6f7ec", color: "#0d2e4f" }}
                        className="w-10 h-10 rounded-full font-semibold text-sm flex items-center justify-center shrink-0"
                      >
                        {getInitial(item.person)}
                      </div>
                      <div className="min-w-0">
                        <p
                          style={{ color: "#0d2e4f" }}
                          className="text-sm font-semibold truncate"
                        >
                          {item.person}
                        </p>
                        <p style={{ color: "#486b8a" }} className="text-xs truncate">
                          {item.note}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span style={{ color: "#0d2e4f" }} className="text-sm font-bold">
                        ₱{Number(item.amount).toLocaleString()}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleMarkPaid(item.id)}
                        title="Mark as paid"
                        style={{ color: "#486b8a" }}
                        className="hover:text-[#0d2e4f] text-sm transition cursor-pointer"
                      >
                        ✓
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        title="Delete"
                        style={{ color: "#486b8a" }}
                        className="hover:text-[#b91c1c] text-sm transition cursor-pointer"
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
          <div
            style={{
              backgroundColor: "#f5faff",
              borderColor: "#cce2f0",
              color: "#16487a",
            }}
            className="border rounded-2xl p-6 shadow-xs"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 style={{ color: "#0d2e4f" }} className="text-lg font-bold">
                  You owe
                </h2>
                <p style={{ color: "#486b8a" }} className="text-xs mt-0.5">
                  This is what you need to pay back.
                </p>
              </div>

              <button
                type="button"
                onClick={() => openModalFor("you_owe")}
                style={{ backgroundColor: "#d6f7ec", color: "#0d2e4f" }}
                className="px-3.5 py-1.5 rounded-xl text-xs font-semibold transition shrink-0 cursor-pointer"
              >
                + Add
              </button>
            </div>

            <p style={{ color: "#16487a" }} className="text-2xl font-bold mt-4 mb-4">
              ₱{totalYouOwe.toLocaleString()}
            </p>

            <div style={{ borderColor: "#cce2f0" }} className="divide-y">
              {youOweList.length === 0 ? (
                <p
                  style={{ color: "#486b8a" }}
                  className="py-6 text-sm text-center"
                >
                  No active debts to pay right now.
                </p>
              ) : (
                youOweList.map((item) => (
                  <div
                    key={item.uuid ?? item.id}
                    style={{ borderColor: "#cce2f0" }}
                    className="py-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        style={{ backgroundColor: "#e1eff8", color: "#16487a" }}
                        className="w-10 h-10 rounded-full font-semibold text-sm flex items-center justify-center shrink-0"
                      >
                        {getInitial(item.person)}
                      </div>
                      <div className="min-w-0">
                        <p
                          style={{ color: "#0d2e4f" }}
                          className="text-sm font-semibold truncate"
                        >
                          {item.person}
                        </p>
                        <p style={{ color: "#486b8a" }} className="text-xs truncate">
                          {item.note}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span style={{ color: "#0d2e4f" }} className="text-sm font-bold">
                        ₱{Number(item.amount).toLocaleString()}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleMarkPaid(item.id)}
                        title="Mark as paid"
                        style={{ color: "#486b8a" }}
                        className="hover:text-[#0d2e4f] text-sm transition cursor-pointer"
                      >
                        ✓
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        title="Delete"
                        style={{ color: "#486b8a" }}
                        className="hover:text-[#b91c1c] text-sm transition cursor-pointer"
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
              style={{
                backgroundColor: "#f5faff",
                borderColor: "#cce2f0",
                color: "#16487a",
              }}
              className="border rounded-2xl p-6 w-full max-w-md shadow-lg"
            >
              <h3 style={{ color: "#0d2e4f" }} className="text-xl font-bold">
                New debt
              </h3>
              <p style={{ color: "#486b8a" }} className="text-xs mt-1 mb-4">
                Add someone who owes you or someone you owe.
              </p>

              <div
                style={{ backgroundColor: "#e1eff8" }}
                className="grid grid-cols-2 gap-2 p-1 rounded-xl mb-4"
              >
                <button
                  type="button"
                  onClick={() => setDirection("owed_to_you")}
                  style={
                    direction === "owed_to_you"
                      ? { backgroundColor: "#2fd3a0", color: "#0d2e4f" }
                      : { backgroundColor: "transparent", color: "#486b8a" }
                  }
                  className={`py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    direction === "owed_to_you" ? "font-bold shadow-2xs" : ""
                  }`}
                >
                  Owed to you
                </button>
                <button
                  type="button"
                  onClick={() => setDirection("you_owe")}
                  style={
                    direction === "you_owe"
                      ? { backgroundColor: "#2fd3a0", color: "#0d2e4f" }
                      : { backgroundColor: "transparent", color: "#486b8a" }
                  }
                  className={`py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    direction === "you_owe" ? "font-bold shadow-2xs" : ""
                  }`}
                >
                  You owe
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label
                    style={{ color: "#0d2e4f" }}
                    className="block text-xs font-semibold mb-1"
                  >
                    Person / Place
                  </label>
                  <input
                    type="text"
                    required
                    value={person}
                    onChange={(e) => setPerson(e.target.value)}
                    placeholder="e.g., Ate Joy or Canteen Ate"
                    style={modalInputStyle}
                    className="w-full border rounded-xl px-3.5 py-2 text-sm outline-none focus:ring-2 focus:ring-[#2fd3a0]"
                  />
                </div>

                <div>
                  <label
                    style={{ color: "#0d2e4f" }}
                    className="block text-xs font-semibold mb-1"
                  >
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
                    style={modalInputStyle}
                    className="w-full border rounded-xl px-3.5 py-2 text-sm outline-none focus:ring-2 focus:ring-[#2fd3a0]"
                  />
                </div>

                <div>
                  <label
                    style={{ color: "#0d2e4f" }}
                    className="block text-xs font-semibold mb-1"
                  >
                    Note (optional)
                  </label>
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="e.g., Share for food trip"
                    style={modalInputStyle}
                    className="w-full border rounded-xl px-3.5 py-2 text-sm outline-none focus:ring-2 focus:ring-[#2fd3a0]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 mt-6">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  style={{
                    backgroundColor: "#e1eff8",
                    borderColor: "#cce2f0",
                    color: "#0d2e4f",
                  }}
                  className="px-4 py-2 rounded-xl border text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  style={{ backgroundColor: "#2fd3a0", color: "#0d2e4f" }}
                  className="px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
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