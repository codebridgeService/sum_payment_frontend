// src/services/revenueService.js

import api from "@/lib/api";

export async function fetchRevenueOverview(options = {}) {
  const response = await api.get("/api/admin/revenue/overview", {
    signal: options.signal,
  });

  return response.data?.data ?? response.data;
}
