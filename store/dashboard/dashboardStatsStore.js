// src/store/dashboardStatsStore.js

import { fetchDashboardStats } from "@/services/dashboard/dashboardStatsService";
import { create } from "zustand";

export const useDashboardStatsStore = create((set, get) => ({
  stats: null,
  loading: false,
  error: null,

  fetchStats: async (signal) => {
    if (!get().stats) set({ loading: true });

    try {
      const result = await fetchDashboardStats({ signal });
      set({ stats: result, error: null, loading: false });
    } catch (e) {
      if (e?.name === "CanceledError" || e?.code === "ERR_CANCELED") return;
      set({
        error: e?.response?.data?.message || "Failed to load dashboard stats",
        loading: false,
      });
    }
  },

  reset: () => set({ stats: null, loading: false, error: null }),
}));
