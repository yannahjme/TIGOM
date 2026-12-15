
import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import "./Transactions.css";

// [Dashboard/Transactions integration] Point requests to the Express backend (no Vite proxy configured)
const API_URL = "http://localhost:3001";

const Transactions = () => {
  const [transactions, setTransactions] = useState([]);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [filterCategory, setFilterCategory] = useState("all");
  const [editingTransaction, setEditingTransaction] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // [Dashboard/Transactions integration] Read logged-in user from tigomUser (matches Ramil's login.jsx)
  const storedUser = JSON.parse(
    localStorage.getItem("tigomUser") ||
      sessionStorage.getItem("tigomUser") ||
      localStorage.getItem("user") ||
      "null"
  );
  const userId = storedUser?.id || storedUser?.user_id || storedUser?.userId;

  // Fetch transaction history
  useEffect(() => {
    const fetchTransactions = async () => {
      if (!userId) {
        setError("Please log in to view your transactions.");
        setLoading(false);
        return;
      }

      try {
        // [Dashboard/Transactions integration] Use backend API_URL for GET /api/transactions/:userId
        const response = await axios.get(
          `${API_URL}/api/transactions/${userId}`
        );

        setTransactions(
          Array.isArray(response.data)
            ? response.data
            : response.data.transactions || []
        );
      } catch (err) {
        console.error("Error fetching transactions:", err);
        setError("Unable to load transactions. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchTransactions();
  }, [userId]);

  // Calculate totals
  const totalIncome = useMemo(
    () =>
      transactions
        .filter((t) => t.type?.toLowerCase() === "income")
        .reduce((sum, t) => sum + Number(t.amount || 0), 0),
    [transactions]
  );

  const totalExpenses = useMemo(
    () =>
      transactions
        .filter((t) => t.type?.toLowerCase() === "expense")
        .reduce((sum, t) => sum + Number(t.amount || 0), 0),
    [transactions]
  );

  const balance = totalIncome - totalExpenses;

  // Search and filter
  const filteredTransactions = useMemo(() => {
    return transactions.filter((t) => {
      const matchesSearch =
        (t.title || t.name || "")
          .toLowerCase()
          .includes(search.toLowerCase()) ||
        (t.category || "")
          .toLowerCase()
          .includes(search.toLowerCase());

      const matchesType =
        filterType === "all" ||
        t.type?.toLowerCase() === filterType;

      const matchesCategory =
        filterCategory === "all" ||
        t.category === filterCategory;

      return matchesSearch && matchesType && matchesCategory;
    });
  }, [transactions, search, filterType, filterCategory]);

  // Available categories
  const categories = [
    ...new Set(transactions.map((t) => t.category).filter(Boolean)),
  ];

  // Edit transaction
  const handleEdit = (transaction) => {
    setEditingTransaction({ ...transaction });
  };

  const handleEditChange = (e) => {
    const { name, value } = e.target;

    setEditingTransaction((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();

    try {
      const id = editingTransaction._id || editingTransaction.id;

      const updatedData = {
        ...editingTransaction,
        // [Dashboard/Transactions integration] Include user_id so backend verifies ownership on update
        user_id: userId,
        amount: Number(editingTransaction.amount),
      };

      // [Dashboard/Transactions integration] Use backend API_URL for PUT /api/transactions/:id
      const response = await axios.put(
        `${API_URL}/api/transactions/${id}`,
        updatedData
      );

      const savedTransaction = response.data.transaction || response.data;

      setTransactions((prev) =>
        prev.map((t) =>
          (t._id || t.id) === id ? savedTransaction : t
        )
      );

      setEditingTransaction(null);
      alert("Transaction updated successfully!");
    } catch (err) {
      console.error("Error updating transaction:", err);
      alert("Failed to update transaction. Please try again.");
    }
  };

  // Currency formatting
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-PH", {
      style: "currency",
      currency: "PHP",
    }).format(Number(amount || 0));
  };

  // Financial alert preview
  const alerts = useMemo(() => {
    const result = [];

    if (totalIncome > 0) {
      const expensePercentage =
        (totalExpenses / totalIncome) * 100;

      if (expensePercentage >= 80) {
        result.push({
          type: "warning",
          title: "High Spending Alert",
          message:
            "Your expenses have reached at least 80% of your recorded income.",
        });
      }

      if (expensePercentage >= 100) {
        result.push({
          type: "danger",
          title: "Budget Warning",
          message:
            "Your expenses have exceeded your recorded income.",
        });
      }
    }

    const highExpense = transactions.some(
      (t) =>
        t.type?.toLowerCase() === "expense" &&
        Number(t.amount) >= totalIncome * 0.3 &&
        totalIncome > 0
    );

    if (highExpense) {
      result.push({
        type: "warning",
        title: "Large Transaction",
        message:
          "One of your expenses is 30% or more of your recorded income.",
      });
    }

    if (result.length === 0) {
      result.push({
        type: "success",
        title: "Financial Status",
        message:
          "No spending warnings based on your current recorded transactions.",
      });
    }

    return result;
  }, [transactions, totalIncome, totalExpenses]);

  if (loading) {
    return <div className="transactions-page">Loading transactions...</div>;
  }

  return (
    <div className="transactions-page">

      {/* Page Header */}
      <div className="transactions-header">
        <div>
          <h1>Transactions</h1>
          <p>Manage and monitor your financial activities.</p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="transaction-summary">

        <div className="summary-card income-card">
          <span>Total Income</span>
          <h2>{formatCurrency(totalIncome)}</h2>
        </div>

        <div className="summary-card expense-card">
          <span>Total Expenses</span>
          <h2>{formatCurrency(totalExpenses)}</h2>
        </div>

        <div className="summary-card balance-card">
          <span>Remaining Balance</span>
          <h2>{formatCurrency(balance)}</h2>
        </div>

      </div>

      {/* Financial Alert Preview */}
      <section className="financial-alert-section">
        <h2>Financial Alert Preview</h2>
        <p className="section-description">
          A quick overview of your spending status.
        </p>

        <div className="financial-alert-list">
          {alerts.map((alert, index) => (
            <div
              className={`financial-alert ${alert.type}`}
              key={index}
            >
              <div>
                <h4>{alert.title}</h4>
                <p>{alert.message}</p>
              </div>
            </div>
          ))}
        </div>

        <small>
          Preview only. Alerts are calculated from recorded transactions,
          not from a personalized budget.
        </small>
      </section>

      {/* Transaction History */}
      <section className="transaction-history">

        <div className="history-heading">
          <div>
            <h2>Transaction History</h2>
            <p className="section-description">
              View, search, filter, and edit your transactions.
            </p>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="transaction-controls">

          <input
            type="text"
            placeholder="Search transactions..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
          >
            <option value="all">All Types</option>
            <option value="income">Income</option>
            <option value="expense">Expenses</option>
          </select>

          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
          >
            <option value="all">All Categories</option>
            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>

        </div>

        {error && <p className="transaction-error">{error}</p>}

        {/* Transaction Table */}
        <div className="transaction-table-container">
          <table className="transaction-table">

            <thead>
              <tr>
                <th>Transaction</th>
                <th>Category</th>
                <th>Date</th>
                <th>Type</th>
                <th>Amount</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredTransactions.length > 0 ? (
                filteredTransactions.map((transaction) => (
                  <tr key={transaction._id || transaction.id}>
                    <td>
                      {transaction.title || transaction.name || "Untitled"}
                    </td>

                    <td>{transaction.category || "Uncategorized"}</td>

                    <td>
                      {transaction.date
                        ? new Date(transaction.date).toLocaleDateString()
                        : "—"}
                    </td>

                    <td>
                      <span
                        className={`transaction-type ${
                          transaction.type?.toLowerCase()
                        }`}
                      >
                        {transaction.type}
                      </span>
                    </td>

                    <td
                      className={
                        transaction.type?.toLowerCase() === "income"
                          ? "income-amount"
                          : "expense-amount"
                      }
                    >
                      {transaction.type?.toLowerCase() === "income"
                        ? "+"
                        : "-"}
                      {formatCurrency(transaction.amount)}
                    </td>

                    <td>
                      <button
                        className="edit-transaction-btn"
                        onClick={() => handleEdit(transaction)}
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="no-transactions">
                    No transactions found.
                  </td>
                </tr>
              )}
            </tbody>

          </table>
        </div>
      </section>

      {/* Edit Transaction Modal */}
      {editingTransaction && (
        <div className="edit-modal-overlay">
          <div className="edit-modal">

            <h2>Edit Transaction</h2>

            <form onSubmit={handleSaveEdit}>

              <label>Transaction Name</label>
              <input
                type="text"
                name="title"
                value={editingTransaction.title || editingTransaction.name || ""}
                onChange={handleEditChange}
                required
              />

              <label>Amount (PHP)</label>
              <input
                type="number"
                name="amount"
                value={editingTransaction.amount}
                onChange={handleEditChange}
                min="0.01"
                step="0.01"
                required
              />

              <label>Category</label>
              <input
                type="text"
                name="category"
                value={editingTransaction.category || ""}
                onChange={handleEditChange}
                required
              />

              <label>Date</label>
              <input
                type="date"
                name="date"
                value={
                  editingTransaction.date
                    ? new Date(
                        new Date(editingTransaction.date).getTime() -
                        new Date(editingTransaction.date).getTimezoneOffset() *
                        60000
                      ).toISOString().slice(0, 10)
                    : ""
                }
                onChange={handleEditChange}
                required
              />

              <label>Transaction Type</label>
              <select
                name="type"
                value={editingTransaction.type || "expense"}
                onChange={handleEditChange}
              >
                <option value="income">Income</option>
                <option value="expense">Expense</option>
              </select>

              <div className="edit-modal-actions">
                <button type="submit" className="save-edit-btn">
                  Save Changes
                </button>

                <button
                  type="button"
                  className="cancel-edit-btn"
                  onClick={() => setEditingTransaction(null)}
                >
                  Cancel
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default Transactions;