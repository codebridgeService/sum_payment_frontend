// src/components/system/SystemStatusWidget.jsx

"use client";

import { useEffect } from "react";

import { useSystemStatusStore } from "@/store/system/systemStatusStore";

export default function SystemStatusWidget() {
  const status = useSystemStatusStore((state) => state.status);
  const loading = useSystemStatusStore((state) => state.loading);
  const error = useSystemStatusStore((state) => state.error);
  const startRealtime = useSystemStatusStore((state) => state.startRealtime);
  const stopRealtime = useSystemStatusStore((state) => state.stopRealtime);

  useEffect(() => {
    startRealtime();

    return () => stopRealtime();
  }, [startRealtime, stopRealtime]);

  if (loading && !status) return <p>កំពុងផ្ទុក...</p>;
  if (error) return <p className="text-red-500">{error}</p>;

  return <pre className="text-xs">{JSON.stringify(status, null, 2)}</pre>;
}
