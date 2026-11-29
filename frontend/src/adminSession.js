export const ADMIN_SESSION_KEY = "wandershield_admin_secret";

export function getAdminHeaders() {
  const secret = sessionStorage.getItem(ADMIN_SESSION_KEY);
  return secret ? { "X-Admin-Secret": secret } : {};
}

export function clearAdminSession() {
  sessionStorage.removeItem(ADMIN_SESSION_KEY);
}

export function hasAdminSecret() {
  try {
    return Boolean(sessionStorage.getItem(ADMIN_SESSION_KEY));
  } catch {
    return false;
  }
}
