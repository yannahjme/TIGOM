import React from "react";
import "./CategoryBudgetCard.css";

function CategoryBudgetCard() {
  const totalLimit = 6700;
  const totalSpent = 0;

  const percentage =
    totalLimit > 0
      ? Math.min((totalSpent / totalLimit) * 100, 100)
      : 0;

  const expenseCategories = [
    {
      name: "Food",
      icon: "🍽️",
      limit: 3000,
      spent: 0,
      color: "#c58b63",
    },
    {
      name: "Transportation",
      icon: "🚌",
      limit: 800,
      spent: 0,
      color: "#568c7b",
    },
    {
      name: "Prepaid Load",
      icon: "📱",
      limit: 500,
      spent: 0,
      color: "#c58b63",
    },
    {
      name: "School",
      icon: "🎓",
      limit: 1200,
      spent: 0,
      color: "#b66b7a",
    },
    {
      name: "Wants",
      icon: "🛍️",
      limit: 700,
      spent: 0,
      color: "#b66b7a",
    },
    {
      name: "Savings",
      icon: "💰",
      limit: 500,
      spent: 0,
      color: "#568c7b",
    },
  ];

  const incomeCategories = [
    {
      name: "Allowance",
      icon: "💵",
      amount: 0,
      color: "#568c7b",
    },
    {
      name: "Sideline",
      icon: "💼",
      amount: 0,
      color: "#c58b63",
    },
    {
      name: "Gifts",
      icon: "🎁",
      amount: 0,
      color: "#b66b7a",
    },
  ];

  const formatCurrency = (amount) =>
    `₱${amount.toLocaleString("en-PH")}`;

  return (
    <div className="category-budget-container">
      {/* Monthly spending limit and category count */}
      <div className="category-summary-row">
        <section className="budget-summary-card">
          <div className="budget-card-top">
            <div>
              <p className="budget-label">
                KABUUANG LIMIT NGAYONG BUWAN
              </p>
              <h2>{formatCurrency(totalLimit)}</h2>
            </div>

            <span className="budget-percentage">
              {Math.round(percentage)}% nagamit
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
            {formatCurrency(totalSpent)} ang nagastos sa lahat ng
            category ngayong buwan.
          </p>
        </section>

        <section className="category-count-card">
          <p className="budget-label">BILANG NG CATEGORY</p>
          <h2>{expenseCategories.length}</h2>
          <p className="category-count-description">
            Para sa gastos, plus {incomeCategories.length} para sa kita.
          </p>
          <div className="category-count-dots" aria-hidden="true">
            {expenseCategories.map((category) => (
              <span
                key={category.name}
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
              <article className="category-card" key={category.name}>
                <div className="category-card-top">
                  <div className="category-info">
                    <div
                      className="category-icon"
                      style={{
                        color: category.color,
                        backgroundColor: `${category.color}18`,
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
                      backgroundColor: category.color,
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
              key={income.name}
            >
              <div className="category-info">
                <div
                  className="category-icon"
                  style={{
                    color: income.color,
                    backgroundColor: `${income.color}18`,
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
