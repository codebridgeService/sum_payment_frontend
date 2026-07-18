// src/services/dashboardStatsService.js

import api from "@/lib/api";

export async function fetchDashboardStats(options = {}) {
  const response = await api.get("/api/admin/dashboard/stats", {
    signal: options.signal,
  });

  return response.data?.data ?? response.data;
}
