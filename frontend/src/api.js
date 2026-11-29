/**
 * API base URL. In dev, use same-origin `/api/...` (Vite proxies to backend).
 * Set VITE_API_URL in .env for production (e.g. https://api.example.com).
 */
export function apiUrl(path) {
  const p = path.startsWith("/") ? path : `/${path}`;
  const base = import.meta.env.VITE_API_URL;
  if (base) {
    return `${String(base).replace(/\/$/, "")}${p}`;
  }
  return p;
}
