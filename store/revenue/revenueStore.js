// src/store/revenueStore.js

import { fetchRevenueOverview } from "@/services/revenue/revenueService";
import { create } from "zustand";

export const useRevenueStore = create((set, get) => ({
  data: null,
  loading: false,
  error: null,
  currency: "usd", // 'usd' | 'khr'
  lastFetchedAt: null,

  setCurrency: (currency) => set({ currency }),

  fetchOverview: async (signal) => {
    // Skip only the spinner on background refreshes — always refetch data
    const isFirstLoad = !get().data;
    if (isFirstLoad) set({ loading: true });

    try {
      const result = await fetchRevenueOverview({ signal });

      console.log(result);
      
      set({
        data: result,
        error: null,
        loading: false,
        lastFetchedAt: Date.now(),
      });
    } catch (e) {
      if (e?.name === "CanceledError" || e?.code === "ERR_CANCELED") return;
      set({
        error: e?.response?.data?.message || "Failed to load revenue data",
        loading: false,
      });
    }
  },

  reset: () =>
    set({ data: null, loading: false, error: null, lastFetchedAt: null }),
}));
