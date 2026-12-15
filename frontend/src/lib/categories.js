import { uuidv4 } from "../utils/uuid";

// Expense categories are managed on the Categories page and used by
// Add Expense and Budget Management, so all three read this one list.

export const SAVINGS_CATEGORY = "Savings"; // money moved into savings, not spending

export const DEFAULT_CATEGORIES = [
  { id: "foods-drinks", uuid: uuidv4(), name: "Foods & Drinks", icon: "🍔", limit: 3000 },
  { id: "transportation", uuid: uuidv4(), name: "Transportation", icon: "🚌", limit: 1500 },
  { id: "education", uuid: uuidv4(), name: "Education", icon: "🎓", limit: 2000 },
  { id: "personal-needs", uuid: uuidv4(), name: "Personal Needs", icon: "🧴", limit: 1000 },
  { id: "entertainment", uuid: uuidv4(), name: "Entertainment", icon: "🎮", limit: 800 },
  { id: "others", uuid: uuidv4(), name: "Others", icon: "📦", limit: 500 },
];

export const INCOME_CATEGORIES = [
  { id: "allowance", uuid: uuidv4(), name: "Allowance", icon: "👛" },
  { id: "part-time", uuid: uuidv4(), name: "Part-Time / Gig", icon: "💼" },
  { id: "gift", uuid: uuidv4(), name: "Gift / Bonus", icon: "🎁" },
  { id: "refund", uuid: uuidv4(), name: "Refund", icon: "↩️" },
];

export const categoriesKey = (userId) =>
  `tigom_categories_v1_${userId || "guest"}`;

export const isValidList = (list) =>
  Array.isArray(list) &&
  list.every((c) => c && typeof c.id === "string" && typeof c.name === "string");

export function loadCategories(userId) {
  try {
    const saved = JSON.parse(localStorage.getItem(categoriesKey(userId)));
    if (!isValidList(saved)) return DEFAULT_CATEGORIES;
    return saved.map((c) => ({ ...c, uuid: c.uuid || uuidv4() }));
  } catch {
    return DEFAULT_CATEGORIES;
  }
}