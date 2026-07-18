"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { useAuthStore } from "@/store/auth/auth";
import { useSystemStatusStore } from "@/store/system/systemStatusStore";

import SystemOverviewCard from "@/components/admin/SystemOverviewCard";
import RevenueOverview from "@/components/admin/Revenueoverview";
import DashboardStats from "@/components/admin/DashboardStats";
import RecentPaymentsTable from "@/components/admin/payments/RecentPaymentsTable";

/*
|--------------------------------------------------------------------------
| Static demo data (Recent Payments table only)
|--------------------------------------------------------------------------
*/
const recentPayments = [
  {
    id: "PAY-10001",
    customer: "Kheang Senghorng",
    package: "Enterprise",
    amount: "$25.00",
    status: "Completed",
    date: "11 Jul 2026",
  },
  {
    id: "PAY-10002",
    customer: "Sok Dara",
    package: "Business",
    amount: "$15.00",
    status: "Completed",
    date: "11 Jul 2026",
  },
  {
    id: "PAY-10003",
    customer: "Chan Vanna",
    package: "Starter",
    amount: "$8.00",
    status: "Pending",
    date: "10 Jul 2026",
  },
  {
    id: "PAY-10004",
    customer: "Nita Kim",
    package: "Enterprise",
    amount: "$25.00",
    status: "Failed",
    date: "10 Jul 2026",
  },
];

export default function AdminDashboardPage() {
  const router = useRouter();

  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const isLoading = useAuthStore((state) => state.isLoading);

  const systemStatus = useSystemStatusStore((state) => state.status);
  const systemLoading = useSystemStatusStore((state) => state.loading);
  const connected = useSystemStatusStore((state) => state.connected);
  const startRealtime = useSystemStatusStore((state) => state.startRealtime);
  const stopRealtime = useSystemStatusStore((state) => state.stopRealtime);

  useEffect(() => {
    startRealtime();
    return () => stopRealtime();
  }, [startRealtime, stopRealtime]);

  const telegramGroups = systemStatus?.services?.bot?.groups;

  const groupStats = [
    {
      title: "Connected Groups",
      value: telegramGroups?.total_connected ?? 0,
      change: `${telegramGroups?.online ?? 0} online`,
      description: "Groups connected to packages",
      icon: GroupIcon,
      status: systemStatus?.services?.bot?.ok ? "healthy" : "warning",
    },
    {
      title: "Online Groups",
      value: telegramGroups?.online ?? 0,
      change: `${telegramGroups?.offline ?? 0} offline`,
      description: "Available through Telegram listener",
      icon: OnlineIcon,
      status: (telegramGroups?.offline ?? 0) > 0 ? "warning" : "healthy",
    },
    {
      title: "Active Groups",
      value: telegramGroups?.active ?? 0,
      change: `${telegramGroups?.inactive ?? 0} inactive`,
      description: "Recently active Telegram groups",
      icon: ActivityIcon,
      status: "healthy",
    },
    {
      title: "Disconnected",
      value: telegramGroups?.disconnected ?? 0,
      change: "Removed",
      description: "Groups disconnected from packages",
      icon: DisconnectedIcon,
      status: "neutral",
    },
  ];

  async function handleLogout() {
    await logout();
    router.replace("/login");
  }

  return (
    <main className="min-h-screen bg-[#F7F8FC] p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-8">
        {/* Header */}
        <header className="flex flex-col gap-4 rounded-3xl bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between border border-gray-100">
          <div>
            <p className="text-sm font-medium text-[#7C5CFC]">
              Admin Dashboard
            </p>
            <h1 className="mt-1 text-2xl font-bold text-gray-900 sm:text-3xl">
              Welcome back, {user?.first_name || "Admin"}
            </h1>
            <p className="mt-2 text-sm text-gray-500">
              Here is what is happening with your system today.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => router.push("/admin/packages")}
              className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
            >
              Manage Packages
            </button>
            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoading}
              className="rounded-xl bg-[#7C5CFC] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#6B4FE0] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading ? "Logging out..." : "Logout"}
            </button>
          </div>
        </header>

        {/* Main Stats — live data */}
        <DashboardStats />

        {/* Telegram Monitoring Section */}
        <section>
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                Telegram Groups
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Realtime Telegram group monitoring
              </p>
            </div>
            <div
              className={`inline-flex w-fit items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${
                connected
                  ? "bg-green-50 text-green-600"
                  : "bg-yellow-50 text-yellow-600"
              }`}
            >
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  connected ? "animate-pulse bg-green-500" : "bg-yellow-500"
                }`}
              />
              {connected ? "Realtime connected" : "Realtime offline"}
            </div>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {groupStats.map((item) => (
              <TelegramGroupStatCard
                key={item.title}
                item={item}
                loading={systemLoading && !telegramGroups}
              />
            ))}
          </div>
        </section>

        {/* Revenue + System Overview Grid */}
        <section className="grid gap-6 lg:grid-cols-[1.4fr_0.6fr]">
          <RevenueOverview />
          <SystemOverviewCard />
        </section>

        {/* Recent Payments Table */}
        <RecentPaymentsTable />
      </div>
    </main>
  );
}

/*
|--------------------------------------------------------------------------
| UI Helper Components
|--------------------------------------------------------------------------
*/

function TelegramGroupStatCard({ item, loading }) {
  const Icon = item.icon;
  const badgeStyles = {
    healthy: "bg-green-50 text-green-600",
    warning: "bg-yellow-50 text-yellow-600",
    neutral: "bg-gray-100 text-gray-500",
  };

  if (loading) {
    return (
      <article className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm">
        <div className="flex items-start justify-between">
          <div className="h-12 w-12 animate-pulse rounded-2xl bg-gray-100" />
          <div className="h-6 w-20 animate-pulse rounded-full bg-gray-100" />
        </div>
        <div className="mt-6 h-4 w-28 animate-pulse rounded bg-gray-100" />
        <div className="mt-3 h-9 w-16 animate-pulse rounded bg-gray-100" />
      </article>
    );
  }

  return (
    <article className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#7C5CFC]/10 text-[#7C5CFC]">
          <Icon />
        </div>
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
            badgeStyles[item.status] ?? badgeStyles.neutral
          }`}
        >
          {item.change}
        </span>
      </div>
      <p className="mt-6 text-sm font-medium text-gray-500">{item.title}</p>
      <h2 className="mt-2 text-3xl font-bold text-gray-900">{item.value}</h2>
      <p className="mt-2 text-xs text-gray-400">{item.description}</p>
    </article>
  );
}

function StatusBadge({ status }) {
  const styles = {
    Completed: "bg-green-50 text-green-600",
    Pending: "bg-yellow-50 text-yellow-600",
    Failed: "bg-red-50 text-red-600",
  };
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
        styles[status] || "bg-gray-100 text-gray-600"
      }`}
    >
      {status}
    </span>
  );
}

function TableHeading({ children }) {
  return (
    <th className="whitespace-nowrap px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-gray-400">
      {children}
    </th>
  );
}

function TableCell({ children }) {
  return (
    <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-600">
      {children}
    </td>
  );
}

/*
|--------------------------------------------------------------------------
| Icons (used by Telegram group cards)
|--------------------------------------------------------------------------
*/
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
function GroupIcon() {
  return <UsersIcon />;
}
function OnlineIcon() {
  return (
    <svg {...iconProps} viewBox="0 0 24 24">
      <path d="M5 12.55a11 11 0 0 1 14.08 0M8.5 16a6 6 0 0 1 7 0M12 20h.01" />
    </svg>
  );
}
function ActivityIcon() {
  return (
    <svg {...iconProps} viewBox="0 0 24 24">
      <path d="M3 12h4l3-9 4 18 3-9h4" />
    </svg>
  );
}
function DisconnectedIcon() {
  return (
    <svg {...iconProps} viewBox="0 0 24 24">
      <path d="M5 12.55a11 11 0 0 1 14.08 0M8.5 16a6 6 0 0 1 7 0M3 3l18 18" />
    </svg>
  );
}
