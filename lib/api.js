// src/lib/api.js

import { useAuthStore } from "@/store/auth/auth";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

function buildUrl(path, params = null) {
  const cleanBase = BASE_URL.replace(/\/+$/, "");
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

async function parseResponse(response) {
  const contentType = response.headers.get("content-type");

  if (!contentType?.includes("application/json")) {
    return null;
  }

  return response.json().catch(() => null);
}

async function request(method, path, data = null, options = {}) {
  const token = useAuthStore.getState().token;

  const isFormData =
    typeof FormData !== "undefined" && data instanceof FormData;

  const headers = {
    Accept: "application/json",
    "ngrok-skip-browser-warning": "true",
    ...(isFormData
      ? {}
      : {
          "Content-Type": "application/json",
        }),
    ...(token
      ? {
          Authorization: `Bearer ${token}`,
        }
      : {}),
    ...(options.headers || {}),
  };

  const config = {
    method,
    headers,
    cache: options.cache ?? "no-store",
    signal: options.signal,
  };

  if (data !== null && data !== undefined && method !== "GET") {
    config.body = isFormData ? data : JSON.stringify(data);
  }

  let response;

  try {
    response = await fetch(buildUrl(path, options.params), config);
  } catch (error) {
    const networkError = new Error("Unable to connect to the server.");

    networkError.status = 0;
    networkError.cause = error;

    throw networkError;
  }

  const responseData = await parseResponse(response);

  if (response.status === 401) {
    useAuthStore.getState().logout();

    if (
      typeof window !== "undefined" &&
      window.location.pathname !== "/login"
    ) {
      window.location.replace("/login");
    }

    const unauthorizedError = new Error(
      responseData?.message || "Your session has expired. Please log in again."
    );

    unauthorizedError.status = 401;
    unauthorizedError.data = responseData;

    throw unauthorizedError;
  }

  if (!response.ok) {
    const error = new Error(
      responseData?.message ||
        responseData?.error ||
        `Request failed with status ${response.status}.`
    );

    error.status = response.status;
    error.data = responseData;
    error.errors = responseData?.errors ?? {};

    throw error;
  }

  return {
    data: responseData,
    status: response.status,
    ok: response.ok,
  };
}

const api = {
  get(path, options = {}) {
    return request("GET", path, null, options);
  },

  post(path, data = {}, options = {}) {
    return request("POST", path, data, options);
  },

  put(path, data = {}, options = {}) {
    return request("PUT", path, data, options);
  },

  patch(path, data = {}, options = {}) {
    return request("PATCH", path, data, options);
  },

  delete(path, options = {}) {
    return request("DELETE", path, options.data ?? null, options);
  },
};

export default api;

/*
|--------------------------------------------------------------------------
| Authentication
|--------------------------------------------------------------------------
*/

export async function login(email, password) {
  if (!email) {
    throw new Error("Email is required.");
  }

  if (!password) {
    throw new Error("Password is required.");
  }

  const response = await api.post("/api/auth/login", {
    email,
    password,
  });

  const payload = response.data?.data ?? response.data;

  const token = payload?.token;
  const user = payload?.user;

  if (!token) {
    throw new Error("The server did not return an authentication token.");
  }

  useAuthStore.getState().setAuth(token, user ?? null);

  return payload;
}

export async function register(payload) {
  if (!payload) {
    throw new Error("Registration data is required.");
  }

  const response = await api.post("/api/auth/register", payload);

  const data = response.data?.data ?? response.data;

  if (data?.token) {
    useAuthStore.getState().setAuth(data.token, data.user ?? null);
  }

  return data;
}

export async function telegramLogin(payload) {
  if (!payload) {
    throw new Error("Telegram authentication data is required.");
  }

  const response = await api.post("/api/auth/telegram/login", payload);

  const data = response.data?.data ?? response.data;

  if (!data?.token) {
    throw new Error("The server did not return an authentication token.");
  }

  useAuthStore.getState().setAuth(data.token, data.user ?? null);

  return data;
}

export async function logout() {
  try {
    await api.post("/api/auth/logout");
  } finally {
    useAuthStore.getState().logout();
  }
}

export async function getMe() {
  const response = await api.get("/api/auth/me");

  const payload = response.data?.data ?? response.data;

  const user = payload?.user ?? payload;

  if (user) {
    const token = useAuthStore.getState().token;

    useAuthStore.getState().setAuth(token, user);
  }

  return user;
}

/*
|--------------------------------------------------------------------------
| Application endpoints
|--------------------------------------------------------------------------
*/

export const getStats = () => api.get("/api/stats");

export const getGroups = () => api.get("/api/groups");

export function getPayments(params = {}) {
  return api.get("/api/payments", {
    params: {
      group: params.group,
      currency: params.currency,
      page: params.page,
      per_page: params.perPage,
    },
  });
}
