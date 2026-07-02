// Global auth state with Zustand.
// `persist` saves it to localStorage so a page refresh keeps you logged in.
// Read it in components with useAuthStore((s) => s.user),
// or outside React (e.g. in lib/api.js) with useAuthStore.getState().

import { create } from "zustand";
import { persist } from "zustand/middleware";

export const useAuthStore = create(
  persist(
    (set) => ({
      token: null,
      user: null,

      // called after a successful login
      setAuth: (token, user) => set({ token, user }),

      // clears everything on sign-out / 401
      logout: () => set({ token: null, user: null }),
    }),
    {
      name: "admin-auth", // localStorage key
    },
  ),
);