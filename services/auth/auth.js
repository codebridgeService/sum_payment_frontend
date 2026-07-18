// src/services/authService.js

import api from "@/lib/api";

export const authService = {
  register: (payload) => {
    if (!payload) {
      throw new Error("Registration data is required");
    }

    return api.post("/api/auth/register", payload);
  },

  login: (credentials) =>
    api.post("/api/auth/login", {
      login: credentials.login,
      password: credentials.password,
      remember: Boolean(credentials.remember),
    }),
    
  telegramLogin: (payload) => {
    if (!payload) {
      throw new Error("Telegram authentication data is required");
    }

    return api.post("/api/auth/telegram/login", payload);
  },

  me: () => {
    return api.get("/api/auth/me");
  },

  logout: () => {
    return api.post("/api/auth/logout", {});
  },
};
