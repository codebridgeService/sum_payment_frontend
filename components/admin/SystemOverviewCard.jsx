// src/components/admin/SystemOverviewCard.jsx

"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { useSystemStatusStore } from "@/store/system/systemStatusStore";

const SERVICE_KEYS = ["api", "redis", "bot", "scheduler"];

const FALLBACK_LABELS = {
  api: "API Server",
  redis: "Redis Cache",
  bot: "Telegram Bot",
  scheduler: "Scheduler",
};

export default function SystemOverviewCard() {
  const router = useRouter();

  const status = useSystemStatusStore((state) => state.status);
  const loading = useSystemStatusStore((state) => state.loading);
  const error = useSystemStatusStore((state) => state.error);
  const connected = useSystemStatusStore((state) => state.connected);
  const lastChanges = useSystemStatusStore((state) => state.lastChanges);
  const lastUpdatedAt = useSystemStatusStore((state) => state.lastUpdatedAt);

  const startRealtime = useSystemStatusStore((state) => state.startRealtime);

  const stopRealtime = useSystemStatusStore((state) => state.stopRealtime);

  useEffect(() => {
    startRealtime();

    return () => {
      stopRealtime();
    };
  }, [startRealtime, stopRealtime]);

  const hasData = Boolean(status?.services);
  const allHealthy = status?.overall === "ok";

  /*
  |--------------------------------------------------------------------------
  | Latest realtime system change
  |--------------------------------------------------------------------------
  */
  const latestChange =
    Array.isArray(lastChanges) && lastChanges.length > 0
      ? lastChanges[0]
      : null;

  /*
  |--------------------------------------------------------------------------
  | Normalize services
  |--------------------------------------------------------------------------
  */
  const services = SERVICE_KEYS.map((key) => {
    const service = status?.services?.[key];

    return {
      key,
      label: service?.label ?? FALLBACK_LABELS[key],
      ok: service?.ok === true,
      statusText: service?.status ?? "unknown",
      lastHeartbeat: service?.last_heartbeat ?? null,
    };
  });

  return (
    <div className="rounded-3xl bg-[#7C5CFC] p-6 text-white shadow-sm">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-white/70">System Overview</p>

          <h2 className="mt-2 text-2xl font-bold">
            {getOverviewTitle({
              loading,
              hasData,
              error,
              allHealthy,
            })}
          </h2>
        </div>

        <RealtimeStatus connected={connected} />
      </div>

      {/* Latest system change */}
      {/* Only show important system changes */}
      {latestChange && latestChange.type !== "changed" && (
        <LatestChangeAlert change={latestChange} />
      )}

      {/* API error */}
      {error && (
        <div className="mt-5 rounded-2xl border border-red-300/20 bg-red-500/20 p-4">
          <p className="text-sm font-semibold">Unable to check system status</p>

          <p className="mt-1 text-xs text-white/70">{error}</p>
        </div>
      )}

      {/* Services */}
      <div className="mt-8 space-y-4">
        {services.map((service) => (
          <StatusRow
            key={service.key}
            label={service.label}
            ok={service.ok}
            statusText={service.statusText}
            loading={loading && !hasData}
          />
        ))}
      </div>

      {/* Footer */}
      <div className="mt-6 flex items-center justify-between text-xs text-white/60">
        <span>
          {connected ? "Realtime monitoring active" : "Using system snapshot"}
        </span>

        {lastUpdatedAt && (
          <span>Updated {formatLastUpdated(lastUpdatedAt)}</span>
        )}
      </div>

      <button
        type="button"
        onClick={() => router.push("/admin/system")}
        className="mt-6 w-full rounded-xl bg-white/15 py-3 text-sm font-semibold transition hover:bg-white/20"
      >
        View system status
      </button>
    </div>
  );
}

function RealtimeStatus({ connected }) {
  return (
    <div
      className={`flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium ${
        connected
          ? "bg-green-400/20 text-green-100"
          : "bg-yellow-400/20 text-yellow-100"
      }`}
    >
      <span
        className={`relative flex h-2.5 w-2.5 ${
          connected ? "animate-pulse" : ""
        }`}
      >
        <span
          className={`absolute inline-flex h-full w-full rounded-full opacity-75 ${
            connected ? "bg-green-300" : "bg-yellow-300"
          }`}
        />

        <span
          className={`relative inline-flex h-2.5 w-2.5 rounded-full ${
            connected ? "bg-green-300" : "bg-yellow-300"
          }`}
        />
      </span>

      {connected ? "Live" : "Offline"}
    </div>
  );
}

function LatestChangeAlert({ change }) {
  const type = change?.type;

  const config = {
    failed: {
      icon: "⚠️",
      title: "Problem detected",
      className: "border-red-300/20 bg-red-500/20",
    },

    recovered: {
      icon: "✅",
      title: "Service recovered",
      className: "border-green-300/20 bg-green-500/20",
    },
  };

  const current = config[type];

  if (!current) {
    return null;
  }

  return (
    <div className={`mt-5 rounded-2xl border p-4 ${current.className}`}>
      <div className="flex items-start gap-3">
        <span className="text-lg">{current.icon}</span>

        <div className="min-w-0">
          <p className="text-sm font-semibold">{current.title}</p>

          <ServiceChangeMessage change={change} />

          {change?.changed_at && (
            <p className="mt-1 text-xs text-white/50">
              {formatDateTime(change.changed_at)}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function StatusRow({ label, ok, statusText, loading }) {
  if (loading) {
    return (
      <div className="flex items-center justify-between rounded-2xl bg-white/10 px-4 py-3">
        <span className="text-sm text-white/80">{label}</span>

        <span className="h-4 w-16 animate-pulse rounded bg-white/20" />
      </div>
    );
  }

  const displayText = formatStatus(statusText);

  return (
    <div
      className={`flex items-center justify-between rounded-2xl border px-4 py-3 transition ${
        ok
          ? "border-transparent bg-white/10"
          : "border-red-300/20 bg-red-500/15"
      }`}
    >
      <div className="flex items-center gap-3">
        <span
          className={`h-2.5 w-2.5 rounded-full ${
            ok ? "bg-green-300" : "animate-pulse bg-red-300"
          }`}
        />

        <span className="text-sm text-white/80">{label}</span>
      </div>

      <span
        className={`text-sm font-semibold ${
          ok ? "text-green-100" : "text-red-100"
        }`}
      >
        {displayText}
      </span>
    </div>
  );
}

function getOverviewTitle({ loading, hasData, error, allHealthy }) {
  if (loading && !hasData) {
    return "Checking system status...";
  }

  if (error && !hasData) {
    return "Unable to load system status";
  }

  if (allHealthy) {
    return "Everything is running normally";
  }

  return "Some services need attention";
}

function formatStatus(status) {
  if (!status) {
    return "Unknown";
  }

  return String(status)
    .replaceAll("_", " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function formatDateTime(value) {
  try {
    return new Intl.DateTimeFormat("en-US", {
      dateStyle: "medium",
      timeStyle: "medium",
    }).format(new Date(value));
  } catch {
    return "";
  }
}

function formatLastUpdated(timestamp) {
  try {
    return new Intl.DateTimeFormat("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }).format(new Date(timestamp));
  } catch {
    return "";
  }
}

function TelegramGroupChangeMessage({ change }) {
  const previousValue = change?.previous_value ?? 0;
  const currentValue = change?.current_value ?? 0;
  const difference = change?.difference ?? 0;

  return (
    <p className="mt-1 text-sm text-white/80">
      {change?.label ?? "Telegram Groups"} changed from{" "}
      <span className="font-semibold text-white">{previousValue}</span> to{" "}
      <span className="font-semibold text-white">{currentValue}</span>
      {difference !== 0 && (
        <span className="ml-2 text-white/60">
          ({difference > 0 ? "+" : ""}
          {difference})
        </span>
      )}
    </p>
  );
}

function ServiceChangeMessage({ change }) {
  return (
    <p className="mt-1 text-sm text-white/80">
      {change?.label ?? change?.service ?? "Service"} is now{" "}
      <span className="font-semibold text-white">
        {formatStatus(change?.current_status)}
      </span>
    </p>
  );
}
