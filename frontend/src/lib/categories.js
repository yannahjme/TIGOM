// Expense categories are managed on the Categories page and used by
// Add Expense and Budget Management, so all three read this one list.

export const SAVINGS_CATEGORY = "Savings"; // money moved into savings, not spending

export const DEFAULT_CATEGORIES = [
  { id: "foods-drinks", name: "Foods & Drinks", icon: "🍔", limit: 3000 },
  { id: "transportation", name: "Transportation", icon: "🚌", limit: 1500 },
  { id: "education", name: "Education", icon: "🎓", limit: 2000 },
  { id: "personal-needs", name: "Personal Needs", icon: "🧴", limit: 1000 },
  { id: "entertainment", name: "Entertainment", icon: "🎮", limit: 800 },
  { id: "others", name: "Others", icon: "📦", limit: 500 },
];

export const INCOME_CATEGORIES = [
  { id: "allowance", name: "Allowance", icon: "👛" },
  { id: "part-time", name: "Part-Time / Gig", icon: "💼" },
  { id: "gift", name: "Gift / Bonus", icon: "🎁" },
  { id: "refund", name: "Refund", icon: "↩️" },
];

export const categoriesKey = (userId) =>
  `tigom_categories_v1_${userId || "guest"}`;

export const isValidList = (list) =>
  Array.isArray(list) &&
  list.every((c) => c && typeof c.id === "string" && typeof c.name === "string");

export function loadCategories(userId) {
  try {
    const saved = JSON.parse(localStorage.getItem(categoriesKey(userId)));
    return isValidList(saved) ? saved : DEFAULT_CATEGORIES;
  } catch {
    return DEFAULT_CATEGORIES;
  }
}
