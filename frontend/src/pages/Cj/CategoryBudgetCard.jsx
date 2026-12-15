import React, { useCallback, useEffect, useMemo, useState } from "react";
import { api, getUserId, onDataChanged } from "../../lib/api";
import { INCOME_CATEGORIES, loadCategories } from "../../lib/categories";
import { isInPeriod } from "../../components/Pauline/dashboardCalc";
import { uuidv4 } from "../../utils/uuid";

const COLORS = ["#16487a", "#2fd3a0", "#0d2e4f"];

function CategoryBudgetCard() {
  const userId = getUserId();
  const [dashboard, setDashboard] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!userId) return;
    try {
      setDashboard(await api(`/api/dashboard/${userId}`));
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }, [userId]);

  useEffect(() => {
    load();
    return onDataChanged(load);
  }, [load]);

  // Categories (and their monthly limits) are the ones set on the Categories
  // page; "spent" and "received" are this month's real entries.
  const { expenseCategories, incomeCategories, totalLimit, totalSpent } =
    useMemo(() => {
      const month = (dashboard?.transactions ?? []).filter((t) =>
        isInPeriod(t.date, "monthly")
      );
      const sum = (type, name) =>
        month
          .filter((t) => t.type === type && t.category === name)
          .reduce((total, t) => total + Number(t.amount || 0), 0);

      const expenses = loadCategories(userId).map((c, i) => ({
        uuid: c.uuid || uuidv4(),
        name: c.name,
        icon: c.icon,
        limit: Number(c.limit) || 0,
        spent: sum("expense", c.name),
        color: COLORS[i % COLORS.length],
      }));
      const income = INCOME_CATEGORIES.map((c, i) => ({
        uuid: c.uuid || uuidv4(),
        name: c.name,
        icon: c.icon,
        amount: sum("income", c.name),
        color: COLORS[i % COLORS.length],
      }));

      return {
        expenseCategories: expenses,
        incomeCategories: income,
        totalLimit: expenses.reduce((t, c) => t + c.limit, 0),
        totalSpent: expenses.reduce((t, c) => t + c.spent, 0),
      };
    }, [dashboard, userId]);

  const percentage =
    totalLimit > 0 ? Math.min((totalSpent / totalLimit) * 100, 100) : 0;

  const formatCurrency = (amount) =>
    `₱${amount.toLocaleString("en-PH")}`;

  return (
    <div className="category-budget-container">
      {!userId && <p>Please log in to see your budget.</p>}
      {error && <p role="alert">{error}</p>}
      {dashboard?.budget && (
        <p className="budget-description">
          Your {dashboard.budget.period} budget from Settings:{" "}
          {formatCurrency(dashboard.budget.limit)}
        </p>
      )}
      {/* Monthly spending limit and category count */}
      <div className="category-summary-row">
        <section className="budget-summary-card">
          <div className="budget-card-top">
            <div>
              <p className="budget-label">TOTAL MONTHLY LIMIT</p>
              <h2>{formatCurrency(totalLimit)}</h2>
            </div>

            <span className="budget-percentage">
              {Math.round(percentage)}% used
            </span>
          </div>

          <div
            className="budget-progress"
            role="progressbar"
            aria-label="Monthly spending limit used"
            aria-valuenow={Math.round(percentage)}
            aria-valuemin="0"
            aria-valuemax="100"
          >
            <div
              className="budget-progress-fill"
              style={{ width: `${percentage}%` }}
            />
          </div>

          <p className="budget-description">
            {formatCurrency(totalSpent)} spent across all categories this month.
          </p>
        </section>

        <section className="category-count-card">
          <p className="budget-label">CATEGORY COUNT</p>
          <h2>{expenseCategories.length}</h2>
          <p className="category-count-description">
            For expenses, plus {incomeCategories.length} for income.
          </p>
          <div className="category-count-dots" aria-hidden="true">
            {expenseCategories.map((category) => (
              <span
                key={category.uuid}
                style={{ backgroundColor: category.color }}
              />
            ))}
          </div>
        </section>
      </div>

      {/* Expense categories */}
      <section className="category-section">
        <h3 className="category-section-title">Expenses</h3>

        <div className="category-grid">
          {expenseCategories.map((category) => {
            const categoryPercentage =
              category.limit > 0
                ? Math.min(
                    (category.spent / category.limit) * 100,
                    100
                  )
                : 0;

            return (
              <article className="category-card" key={category.uuid}>
                <div className="category-card-top">
                  <div className="category-info">
                    <div
                      className="category-icon"
                      style={{
                        color: "#0d2e4f",
                        backgroundColor: "#d6f7ec",
                      }}
                      aria-hidden="true"
                    >
                      {category.icon}
                    </div>

                    <div>
                      <h4>{category.name}</h4>
                      <p>Limit {formatCurrency(category.limit)}</p>
                    </div>
                  </div>
                </div>

                <div className="category-spending-info">
                  <span>{formatCurrency(category.spent)} spent</span>
                  <span>{Math.round(categoryPercentage)}%</span>
                </div>

                <div
                  className="category-progress"
                  role="progressbar"
                  aria-label={`${category.name} spending`}
                  aria-valuenow={Math.round(categoryPercentage)}
                  aria-valuemin="0"
                  aria-valuemax="100"
                >
                  <div
                    className="category-progress-fill"
                    style={{
                      width: `${categoryPercentage}%`,
                      backgroundColor: "#2fd3a0",
                    }}
                  />
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Income categories */}
      <section className="category-section income-section">
        <h3 className="category-section-title">Income</h3>

        <div className="category-grid income-grid">
          {incomeCategories.map((income) => (
            <article
              className="category-card income-card"
              key={income.uuid}
            >
              <div className="category-info">
                <div
                  className="category-icon"
                  style={{
                    color: "#0d2e4f",
                    backgroundColor: "#d6f7ec",
                  }}
                  aria-hidden="true"
                >
                  {income.icon}
                </div>

                <div>
                  <h4>{income.name}</h4>
                  <p>Source of income</p>
                </div>
              </div>

              <div className="income-amount">
                <span>{formatCurrency(income.amount)}</span>
                <span className="income-received-label">Received</span>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

export default CategoryBudgetCard;