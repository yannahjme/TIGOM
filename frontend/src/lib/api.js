import { uuidv4 } from "../utils/uuid";

// One place for talking to the backend, so every page uses the same
// address, the same logged-in user, and the same "data changed" signal.

export const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3001";

export function getStoredUser() {
  try {
    const raw =
      localStorage.getItem("tigomUser") || sessionStorage.getItem("tigomUser");
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed?.user || parsed;
  } catch {
    return null;
  }
}

export const getUserId = () => {
  const user = getStoredUser();
  return user?.id || user?.user_id || null;
};

// JSON request helper. Throws an Error whose message is safe to show.
export async function api(path, { method = "GET", body } = {}) {
  const normalizedMethod = method.toUpperCase();
  const payload =
    body && typeof body === "object" && !Array.isArray(body)
      ? normalizedMethod === "POST"
        ? { uuid: uuidv4(), ...body }
        : body
      : body;

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method: normalizedMethod,
      headers: payload ? { "Content-Type": "application/json" } : undefined,
      body: payload ? JSON.stringify(payload) : undefined,
    });
  } catch {
    throw new Error("Cannot reach the server. Make sure the backend is running.");
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || data.error || "Request failed.");
  return data;
}

// Pages that change money data (add / edit / delete an entry, save budget
// settings, edit a wallet) call notifyDataChanged(); anything that shows
// totals (Dashboard, sidebar) listens and reloads, so they never disagree.
const CHANGED = "tigom:data-changed";

export const notifyDataChanged = () => window.dispatchEvent(new Event(CHANGED));

export function onDataChanged(callback) {
  window.addEventListener(CHANGED, callback);
  return () => window.removeEventListener(CHANGED, callback);
}

export const todayLocal = () => {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};