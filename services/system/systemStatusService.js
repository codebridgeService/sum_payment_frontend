// src/services/systemStatusService.js

import api from "@/lib/api";

export async function fetchSystemStatus(options = {}) {
  const response = await api.get("/api/system/status", {
    signal: options.signal,
  });

  return response.data?.data ?? response.data;
}