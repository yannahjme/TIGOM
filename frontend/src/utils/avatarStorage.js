export function getUserAccountKey(user) {
  const idOrEmail = user?.id ?? user?.user_id ?? user?.email;
  return idOrEmail ? String(idOrEmail).trim().toLowerCase() : null;
}

export function getAvatarStorageKey(user) {
  const accountKey = getUserAccountKey(user);
  return accountKey ? `tigom_avatar_${accountKey}` : null;
}

export function loadSavedAvatar(user) {
  const key = getAvatarStorageKey(user);
  if (!key) return "";
  try {
    return localStorage.getItem(key) || "";
  } catch {
    return "";
  }
}

export function saveAvatarForUser(user, avatarDataUrl) {
  const key = getAvatarStorageKey(user);
  if (!key) return;
  try {
    if (avatarDataUrl) {
      localStorage.setItem(key, avatarDataUrl);
    } else {
      localStorage.removeItem(key);
    }
  } catch (err) {
    console.error("Failed to save avatar to localStorage:", err);
  }
}