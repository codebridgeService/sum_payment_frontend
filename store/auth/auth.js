// src/store/auth/auth.js

import { authService } from "@/services/auth/auth";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

const initialState = {
  user: null,
  token: null,
  tokenType: "Bearer",
  expiresIn: null,
  remember: false,
  isAuthenticated: false,
  isLoading: false,
  isInitialized: false,
  error: null,
  validationErrors: {},
};

export const useAuthStore = create(
  persist(
    (set, get) => ({
      ...initialState,

      register: async (payload) => {
        set({
          isLoading: true,
          error: null,
          validationErrors: {},
        });

        try {
          const response = await authService.register(payload);
          const auth = extractAuthData(response);

          set({
            user: auth.user,
            token: auth.token,
            tokenType: auth.tokenType,
            expiresIn: auth.expiresIn,
            isAuthenticated: true,
            isLoading: false,
            error: null,
            validationErrors: {},
          });

          return auth.data;
        } catch (error) {
          const normalizedError = normalizeApiError(error);

          set({
            isLoading: false,
            error: normalizedError.message,
            validationErrors: normalizedError.errors,
          });

          throw normalizedError;
        }
      },

      login: async (credentials) => {
        const loginValue = credentials?.login?.trim();
        const password = credentials?.password;
        const remember = Boolean(credentials?.remember);

        if (!loginValue) {
          const error = {
            message: "Email or phone number is required.",
            status: 422,
            errors: {
              login: ["Email or phone number is required."],
            },
          };

          set({
            error: error.message,
            validationErrors: error.errors,
          });

          throw error;
        }

        if (!password) {
          const error = {
            message: "Password is required.",
            status: 422,
            errors: {
              password: ["Password is required."],
            },
          };

          set({
            error: error.message,
            validationErrors: error.errors,
          });

          throw error;
        }

        // Prevent multiple login requests at the same time.
        if (get().isLoading) {
          return null;
        }

        set({
          isLoading: true,
          error: null,
          validationErrors: {},
        });

        try {
          const response = await authService.login({
            login: loginValue,
            password,
            remember,
          });

          const auth = extractAuthData(response);

          set({
            user: auth.user,
            token: auth.token,
            tokenType: auth.tokenType,
            expiresIn: auth.expiresIn,
            remember: auth.remember ?? remember,
            isAuthenticated: true,
            isLoading: false,
            isInitialized: true,
            error: null,
            validationErrors: {},
          });

          return {
            user: auth.user,
            token: auth.token,
            tokenType: auth.tokenType,
            expiresIn: auth.expiresIn,
            remember: auth.remember ?? remember,
            data: auth.data,
          };
        } catch (error) {
          const normalizedError = normalizeApiError(error);

          set({
            user: null,
            token: null,
            tokenType: "Bearer",
            expiresIn: null,
            remember: false,
            isAuthenticated: false,
            isLoading: false,
            isInitialized: true,
            error: normalizedError.message,
            validationErrors: normalizedError.errors,
          });

          throw normalizedError;
        }
      },

      telegramLogin: async (telegramData) => {
        set({
          isLoading: true,
          error: null,
          validationErrors: {},
        });

        try {
          const response = await authService.telegramLogin(telegramData);
          const auth = extractAuthData(response);

          set({
            user: auth.user,
            token: auth.token,
            tokenType: auth.tokenType,
            expiresIn: auth.expiresIn,
            isAuthenticated: true,
            isLoading: false,
            error: null,
            validationErrors: {},
          });

          return auth.data;
        } catch (error) {
          const normalizedError = normalizeApiError(error);

          set({
            user: null,
            token: null,
            tokenType: "Bearer",
            expiresIn: null,
            isAuthenticated: false,
            isLoading: false,
            error: normalizedError.message,
            validationErrors: normalizedError.errors,
          });

          throw normalizedError;
        }
      },

      fetchMe: async () => {
        if (!get().token) {
          get().clearAuth();

          return null;
        }

        set({
          isLoading: true,
          error: null,
        });

        try {
          const response = await authService.me();
          const data = response?.data ?? response;
          const user = data?.user ?? data?.data?.user ?? data?.data ?? data;

          set({
            user,
            isAuthenticated: true,
            isLoading: false,
            isInitialized: true,
            error: null,
          });

          return user;
        } catch (error) {
          const normalizedError = normalizeApiError(error);

          if (normalizedError.status === 401) {
            get().clearAuth();
          } else {
            set({
              isLoading: false,
              isInitialized: true,
              error: normalizedError.message,
            });
          }

          throw normalizedError;
        }
      },

      logout: async () => {
        set({
          isLoading: true,
          error: null,
        });

        try {
          if (get().token) {
            await authService.logout();
          }
        } catch (error) {
          console.error("Logout request failed:", error);
        } finally {
          get().clearAuth();
        }
      },

      setUser: (user) => {
        set({
          user,
          isAuthenticated: Boolean(user && get().token),
        });
      },

      clearError: () => {
        set({
          error: null,
          validationErrors: {},
        });
      },

      clearAuth: () => {
        set({
          ...initialState,
          isInitialized: true,
        });
      },

      setInitialized: (value = true) => {
        set({
          isInitialized: value,
        });
      },
    }),
    {
      name: "telegram-count-auth",

      storage: createJSONStorage(() => localStorage),

      partialize: (state) => ({
        token: state.token,
        tokenType: state.tokenType,
        expiresIn: state.expiresIn,
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),

      onRehydrateStorage: () => (state) => {
        state?.setInitialized(true);
      },
    }
  )
);

function extractAuthData(response) {
  const data = response?.data?.data ?? response?.data ?? response;

  const token = data?.access_token ?? data?.token ?? null;

  if (!token) {
    throw new Error("Authentication token was not returned.");
  }

  return {
    data,
    token,
    user: data?.user ?? null,
    tokenType: data?.token_type ?? "Bearer",
    expiresIn: data?.expires_in ?? null,
    remember: Boolean(data?.remember),
  };
}

function normalizeApiError(error) {
  const responseData = error?.data ?? error?.response?.data ?? null;

  return {
    message:
      responseData?.message ??
      error?.message ??
      "Unable to sign in. Please try again.",

    status: error?.status ?? error?.response?.status ?? 500,

    errors: responseData?.errors ?? error?.errors ?? {},
  };
}
