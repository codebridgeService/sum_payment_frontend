// src/lib/api.js

import { useAuthStore } from "@/store/auth/auth";

// Thin API client over the Laravel backend.
// Auth token lives in Zustand store, not cookie.

const BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

function buildUrl(path, params = null) {
  const cleanBase = BASE.replace(/\/$/, "");
  const cleanPath = path.startsWith("/") ? path : `/${path}`;

  const url = new URL(`${cleanBase}${cleanPath}`);

  if (params && typeof params === "object") {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    });
  }

  return url.toString();
}

async function request(method, path, data = null, options = {}) {
  const token = useAuthStore.getState().token;

  const isFormData =
    typeof FormData !== "undefined" && data instanceof FormData;

  const headers = {
    Accept: "application/json",
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    "ngrok-skip-browser-warning": "true",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const config = {
    method,
    headers,
    cache: options.cache || "no-store",
  };

  if (data !== null && data !== undefined) {
    config.body = isFormData ? data : JSON.stringify(data);
  }

  const res = await fetch(buildUrl(path, options.params), config);

  const responseData = await res.json().catch(() => null);

  if (res.status === 401) {
    useAuthStore.getState().logout?.();

    if (typeof window !== "undefined") {
      window.location.href = "/login";
    }

    throw new Error("Unauthorized");
  }

  if (!res.ok) {
    const message =
      responseData?.message ||
      responseData?.error ||
      `Request failed (${res.status})`;

    const error = new Error(message);
    error.status = res.status;
    error.data = responseData;

    throw error;
  }

  return {
    data: responseData,
    status: res.status,
    ok: res.ok,
  };
}

const api = {
  get: (path, options = {}) => request("GET", path, null, options),

  post: (path, data = {}, options = {}) => request("POST", path, data, options),

  put: (path, data = {}, options = {}) => request("PUT", path, data, options),

  patch: (path, data = {}, options = {}) =>
    request("PATCH", path, data, options),

  delete: (path, options = {}) =>
    request("DELETE", path, options.data ?? null, options),
};

export default api;

// --- Auth endpoints ---

export async function login(email, password) {
  const res = await api.post("/api/login", {
    email,
    password,
  });

  const data = res.data;

  useAuthStore.getState().setAuth(data.token, data.user);

  return data;
}

export const getMe = () => api.get("/api/me");
export const getStats = () => api.get("/api/stats");
export const getGroups = () => api.get("/api/groups");

export function getPayments(params = {}) {
  return api.get("/api/payments", {
    params: {
      group: params.group,
      currency: params.currency,
      page: params.page,
    },
  });
}
