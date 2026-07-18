"use client";

import { useDashboardStatsStore } from "@/store/dashboard/dashboardStatsStore";
import { useEffect } from "react";

const REFRESH_MS = 60_000;

const fmtNum = (v) => new Intl.NumberFormat("en-US").format(v || 0);

const fmtUSD = (v) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(v || 0);

const fmtKHR = (v) =>
  "៛ " +
  new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(v || 0);

function changeBadge(pct) {
  if (pct === null || pct === undefined)
    return { text: "New", cls: "bg-blue-50 text-blue-600" };
  if (pct > 0) return { text: `+${pct}%`, cls: "bg-green-50 text-green-600" };
  if (pct < 0) return { text: `${pct}%`, cls: "bg-red-50 text-red-600" };
  return { text: "0%", cls: "bg-gray-100 text-gray-500" };
}

export default function DashboardStats() {
  const stats = useDashboardStatsStore((s) => s.stats);
  const loading = useDashboardStatsStore((s) => s.loading);
  const error = useDashboardStatsStore((s) => s.error);
  const fetchStats = useDashboardStatsStore((s) => s.fetchStats);

  useEffect(() => {
    const controller = new AbortController();
    fetchStats(controller.signal);
    const t = setInterval(() => fetchStats(controller.signal), REFRESH_MS);
    return () => {
      controller.abort();
      clearInterval(t);
    };
  }, [fetchStats]);

  if (loading || (!stats && !error)) {
    return (
      <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <article
            key={i}
            className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm"
          >
            <div className="flex items-start justify-between">
              <div className="h-12 w-12 animate-pulse rounded-2xl bg-gray-100" />
              <div className="h-6 w-16 animate-pulse rounded-full bg-gray-100" />
            </div>
            <div className="mt-6 h-4 w-28 animate-pulse rounded bg-gray-100" />
            <div className="mt-3 h-9 w-20 animate-pulse rounded bg-gray-100" />
          </article>
        ))}
      </section>
    );
  }

  if (error && !stats) {
    return (
      <section className="rounded-3xl border border-red-100 bg-red-50 p-6 text-sm text-red-600">
        {error}
        <button
          onClick={() => fetchStats()}
          className="ml-3 font-semibold underline"
        >
          Retry
        </button>
      </section>
    );
  }

  const items = [
    {
      title: "Total Users",
      value: fmtNum(stats.total_users.value),
      change: changeBadge(stats.total_users.change_pct),
      description: `${fmtNum(stats.total_users.new_this_month)} new this month`,
      icon: UsersIcon,
    },
    {
      title: "Active Subscriptions",
      value: fmtNum(stats.active_subscriptions.value),
      change: changeBadge(stats.active_subscriptions.change_pct),
      description: "Currently active packages",
      icon: SubscriptionIcon,
    },
    {
      title: "Total Payments",
      value: fmtNum(stats.total_payments.value),
      change: changeBadge(stats.total_payments.change_pct),
      description: "Successful payment records",
      icon: PaymentIcon,
    },
    {
      title: "Total Revenue",
      value: fmtUSD(stats.revenue_this_month.usd),
      change: changeBadge(stats.revenue_this_month.change_pct),
      description: `${fmtKHR(
        stats.revenue_this_month.khr
      )} · Revenue this month`,
      icon: RevenueIcon,
    },
  ];

  return (
    <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <article
            key={item.title}
            className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
          >
            <div className="flex items-start justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#7C5CFC]/10 text-[#7C5CFC]">
                <Icon />
              </div>
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${item.change.cls}`}
              >
                {item.change.text}
              </span>
            </div>
            <p className="mt-6 text-sm font-medium text-gray-500">
              {item.title}
            </p>
            <h2 className="mt-2 text-3xl font-bold text-gray-900">
              {item.value}
            </h2>
            <p className="mt-2 text-xs text-gray-400">{item.description}</p>
          </article>
        );
      })}
    </section>
  );
}

/* ── Icons ─────────────────────────────────────────────────────── */
const iconProps = {
  width: "22",
  height: "22",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: "2",
  strokeLinecap: "round",
  strokeLinejoin: "round",
};

function UsersIcon() {
  return (
    <svg {...iconProps} viewBox="0 0 24 24">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}
function SubscriptionIcon() {
  return (
    <svg {...iconProps} viewBox="0 0 24 24">
      <rect width="18" height="18" x="3" y="3" rx="2" />
      <path d="M8 12h8M12 8v8" />
    </svg>
  );
}
function PaymentIcon() {
  return (
    <svg {...iconProps} viewBox="0 0 24 24">
      <rect width="20" height="14" x="2" y="5" rx="2" />
      <path d="M2 10h20" />
    </svg>
  );
}
function RevenueIcon() {
  return (
    <svg {...iconProps} viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="10" />
      <path d="M16 8h-6a2 2 0 0 0 0 4h4a2 2 0 0 1 0 4H8M12 18V6" />
    </svg>
  );
}
