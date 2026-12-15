export const DEFAULT_CATEGORIES = [
  { id: "foods-drinks", name: "Foods & Drinks", icon: "🍔", limit: 3000 },
  { id: "transportation", name: "Transportation", icon: "🚌", limit: 1500 },
  { id: "education", name: "Education", icon: "🎓", limit: 2000 },
  { id: "personal-needs", name: "Personal Needs", icon: "🧴", limit: 1000 },
  { id: "entertainment", name: "Entertainment", icon: "🎮", limit: 800 },
  { id: "others", name: "Others", icon: "📦", limit: 500 },
];

export const ICON_CHOICES = [
  "🍔", "🚌", "🎓", "🧴", "🎮", "📦",
  "🛍️", "🏠", "💊", "📱", "🎁", "💡",
];

export const formatLimit = (limit) =>
  limit === null || limit === undefined
    ? "No limit set"
    : `₱${Number(limit).toLocaleString("en-PH")} / month`;