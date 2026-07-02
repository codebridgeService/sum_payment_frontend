// Thin API client over the Laravel backend.
// Auth token now lives in the Zustand store (lib/store.js), not a cookie.

import { useAuthStore } from "./store";

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

// --- core request wrapper ---

async function request(path, init = {}) {
  // read the current token straight from the store (works outside React too)
  const token = useAuthStore.getState().token;

  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  });

  if (res.status === 401) {
    useAuthStore.getState().logout();
    if (typeof window !== "undefined") window.location.href = "/login";
    throw new Error("Unauthorized");
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.message ?? `Request failed (${res.status})`);
  }

  return res.json();
}

// --- endpoints ---
// Expected Laravel routes (api.php):
//   POST /login | GET /me | GET /stats | GET /groups | GET /payments?group=&currency=&page=

export async function login(email, password) {
  const data = await request("/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  // save token + user into the global store
  useAuthStore.getState().setAuth(data.token, data.user);
  return data;
}

export const getMe = () => request("/me");
export const getStats = () => request("/stats");
export const getGroups = () => request("/groups");

export function getPayments(params = {}) {
  const qs = new URLSearchParams();
  if (params.group) qs.set("group", params.group);
  if (params.currency) qs.set("currency", params.currency);
  if (params.page) qs.set("page", String(params.page));
  const suffix = qs.toString() ? `?${qs}` : "";
  return request(`/payments${suffix}`);
}
