"use client";

import { useRevenueStore } from "@/store/revenue/revenueStore";
import { useEffect, useMemo, useState } from "react";

const REFRESH_MS = 60_000;

const fmtUSD = (value) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

const fmtKHR = (value) =>
  "៛ " +
  new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

const fmtNumber = (value) =>
  new Intl.NumberFormat("en-US").format(Number(value) || 0);



const RANGES = [
  { value: "daily", label: "Daily" },
  { value: "7d", label: "Weekly" },
  { value: "30d", label: "Monthly" },
  { value: "12m", label: "Yearly (12m)" },
  { value: "years", label: "All Years" },
];
const CHART_LINES = [
  {
    key: "revenue",
    label: "Revenue",
    stroke: "#7C5CFC",
    dotClass: "bg-[#7C5CFC]",
  },
  {
    key: "users",
    label: "Users",
    stroke: "#22C55E",
    dotClass: "bg-green-500",
  },
  {
    key: "active_subscriptions",
    label: "Active Subscriptions",
    stroke: "#F59E0B",
    dotClass: "bg-amber-500",
  },
  {
    key: "payments",
    label: "Payments",
    stroke: "#3B82F6",
    dotClass: "bg-blue-500",
  },
];
const VB_W = 1000;
const VB_H = 300;


function createSmoothPath(points) {
  if (!points || points.length < 2) {
    return "";
  }

  let path = `M ${points[0].x} ${points[0].y}`;

  for (let index = 0; index < points.length - 1; index++) {
    const current = points[index];
    const next = points[index + 1];

    const controlX = (current.x + next.x) / 2;

    path += ` C ${controlX} ${current.y}, ${controlX} ${next.y}, ${next.x} ${next.y}`;
  }

  return path;
}

export default function RevenueOverview() {
  const data = useRevenueStore((state) => state.data);
  const loading = useRevenueStore((state) => state.loading);
  const error = useRevenueStore((state) => state.error);

  const currency = useRevenueStore((state) => state.currency);
  const setCurrency = useRevenueStore((state) => state.setCurrency);

  const fetchOverview = useRevenueStore((state) => state.fetchOverview);

  const [range, setRange] = useState("daily");

  const [hoverIdx, setHoverIdx] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    fetchOverview(controller.signal);

    const timer = setInterval(() => {
      fetchOverview(controller.signal);
    }, REFRESH_MS);

    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, [fetchOverview]);

  /*
  |--------------------------------------------------------------------------
  | Pick chart series for selected range
  |--------------------------------------------------------------------------
  */
  const chartItems = useMemo(() => {
    if (!data) {
      return [];
    }

    switch (range) {
      case "daily":
        return data.daily ?? [];

      case "7d":
        return (data.daily ?? []).slice(-7);

      case "30d":
        return data.daily ?? [];

      case "12m":
        return data.monthly ?? [];

      case "years":
        return data.yearly ?? [];

      default:
        return [];
    }
  }, [data, range]);

  /*
  |--------------------------------------------------------------------------
  | Normalize chart data
  |--------------------------------------------------------------------------
  */
  const normalizedChartItems = useMemo(() => {
    return chartItems.map((item) => ({
      ...item,

      revenue: Number(item[currency] ?? 0),

      users: Number(item.total_users ?? item.users ?? item.user_count ?? 0),

      active_subscriptions: Number(
        item.active_subscriptions ?? item.subscription_count ?? 0
      ),

      payments: Number(item.total_payments ?? item.payments ?? item.count ?? 0),
    }));
  }, [chartItems, currency]);

  /*
  |--------------------------------------------------------------------------
  | Create one point series for every chart line
  |--------------------------------------------------------------------------
  |
  | Each line uses its own max value.
  | This makes small user/subscription values visible even when revenue
  | or payment counts are much larger.
  |--------------------------------------------------------------------------
  */
  const chartSeries = useMemo(() => {
    const revenueValues = normalizedChartItems.map(
      (item) => Number(item.revenue) || 0
    );

    const countValues = normalizedChartItems.flatMap((item) => [
      Number(item.users) || 0,
      Number(item.active_subscriptions) || 0,
      Number(item.payments) || 0,
    ]);

    const revenueMax = Math.max(1, ...revenueValues) * 1.15;

    const countMax = Math.max(1, ...countValues) * 1.15;

    const createPoints = (key, maxValue) =>
      normalizedChartItems.map((item, index) => ({
        x:
          normalizedChartItems.length === 1
            ? VB_W / 2
            : (index / (normalizedChartItems.length - 1)) * VB_W,

        y: VB_H - ((Number(item[key]) || 0) / maxValue) * VB_H,
      }));

    return {
      revenue: createPoints("revenue", revenueMax),

      users: createPoints("users", countMax),

      active_subscriptions: createPoints("active_subscriptions", countMax),

      payments: createPoints("payments", countMax),
    };
  }, [normalizedChartItems]);
  /*
  |--------------------------------------------------------------------------
  | Revenue area
  |--------------------------------------------------------------------------
  */
  const revenuePath = useMemo(() => {
    const points = chartSeries.revenue ?? [];
    const line = createSmoothPath(points);

    if (!line) {
      return {
        line: "",
        area: "",
      };
    }

    return {
      line,
      area: `${line} L ${VB_W} ${VB_H} L 0 ${VB_H} Z`,
    };
  }, [chartSeries]);

  /*
  |--------------------------------------------------------------------------
  | X axis labels
  |--------------------------------------------------------------------------
  */
  const xLabels = useMemo(() => {
    if (normalizedChartItems.length === 0) {
      return [];
    }

    const step = Math.max(1, Math.ceil(normalizedChartItems.length / 6));

    return normalizedChartItems.filter(
      (_, index) =>
        index % step === 0 || index === normalizedChartItems.length - 1
    );
  }, [normalizedChartItems]);

  if (error && !data) {
    return (
      <div className="rounded-[2rem] border border-gray-100 bg-white p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
        <h2 className="text-2xl font-bold tracking-tight text-[#1A1C21]">
          Revenue Growth
        </h2>

        <div className="mt-6 rounded-2xl bg-red-50 p-4 text-sm text-red-500">
          {error}

          <button
            type="button"
            onClick={() => fetchOverview()}
            className="ml-3 font-bold underline"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (loading || !data) {
    return (
      <div className="h-96 w-full animate-pulse rounded-[2rem] bg-gray-50" />
    );
  }


  const hoveredItem = hoverIdx !== null ? normalizedChartItems[hoverIdx] : null;

  const hoveredRevenuePoint =
    hoverIdx !== null ? chartSeries.revenue?.[hoverIdx] : null;

  const getTooltipDate = (item) => {
    return item?.date ?? item?.month ?? item?.year ?? item?.label ?? "";
  };

  return (
    <div className="rounded-[2rem] border border-gray-100 bg-white p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#1A1C21]">
            Revenue Growth
          </h2>

          <p className="mt-1 text-xs font-medium uppercase tracking-wider text-gray-400">
            Business Growth Overview
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Currency Toggle */}
          <div className="flex rounded-xl bg-gray-50 p-1 text-[10px] font-bold">
            {["usd", "khr"].map((option) => (
              <button
                type="button"
                key={option}
                onClick={() => setCurrency(option)}
                className={`rounded-lg px-3 py-1.5 transition ${
                  currency === option
                    ? "bg-white text-[#7C5CFC] shadow-sm"
                    : "text-gray-400"
                }`}
              >
                {option.toUpperCase()}
              </button>
            ))}
          </div>

          {/* Range Selector */}
          <div className="relative">
            <select
              value={range}
              onChange={(event) => {
                setRange(event.target.value);
                setHoverIdx(null);
              }}
              className="cursor-pointer appearance-none rounded-xl bg-[#F0F2FA] py-2.5 pl-4 pr-10 text-sm font-bold text-[#7C5CFC] outline-none"
            >
              {RANGES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>

            <div className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#7C5CFC]">
              <svg
                width="12"
                height="12"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                viewBox="0 0 24 24"
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Chart Legend */}
      <div className="mt-10 flex flex-wrap items-center gap-5">
        {CHART_LINES.map((line) => (
          <div
            key={line.key}
            className="flex items-center gap-2 text-xs font-medium text-gray-500"
          >
            <span className={`h-2.5 w-2.5 rounded-full ${line.dotClass}`} />

            {line.label}
          </div>
        ))}
      </div>

      {/* Multi Line Chart */}
      <div
        className="relative mt-8 h-72 w-full px-2"
        onMouseLeave={() => setHoverIdx(null)}
      >
        <svg
          viewBox={`0 0 ${VB_W} ${VB_H}`}
          className="h-full w-full overflow-visible"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="revenueChartFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7C5CFC" stopOpacity="0.15" />

              <stop offset="100%" stopColor="#7C5CFC" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Revenue Area */}
          {revenuePath.area && (
            <path d={revenuePath.area} fill="url(#revenueChartFill)" />
          )}

          {/* Multiple Lines */}
          {CHART_LINES.map((line) => {
            const points = chartSeries[line.key] ?? [];

            const path = createSmoothPath(points);

            if (!path) {
              return null;
            }

            return (
              <path
                key={line.key}
                d={path}
                fill="none"
                stroke={line.stroke}
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            );
          })}

          {/* Hover Vertical Guide */}
          {hoveredRevenuePoint && (
            <line
              x1={hoveredRevenuePoint.x}
              y1="0"
              x2={hoveredRevenuePoint.x}
              y2={VB_H}
              stroke="#7C5CFC"
              strokeOpacity="0.25"
              strokeWidth="1.5"
              strokeDasharray="4 4"
              vectorEffect="non-scaling-stroke"
            />
          )}
        </svg>

        {/* Hover Dots */}
        {hoverIdx !== null &&
          CHART_LINES.map((line) => {
            const point = chartSeries[line.key]?.[hoverIdx];

            if (!point) {
              return null;
            }

            return (
              <div
                key={line.key}
                className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-md"
                style={{
                  backgroundColor: line.stroke,

                  left: `${(point.x / VB_W) * 100}%`,

                  top: `${(point.y / VB_H) * 100}%`,
                }}
              />
            );
          })}

        {/* Tooltip */}
        {hoveredItem && hoveredRevenuePoint && (
          <div
            className="pointer-events-none absolute z-20 min-w-[190px] -translate-x-1/2 rounded-2xl bg-[#111827] px-4 py-3 text-xs text-white shadow-xl"
            style={{
              left: `${Math.min(
                88,
                Math.max(12, (hoveredRevenuePoint.x / VB_W) * 100)
              )}%`,

              top: `${Math.max(0, (hoveredRevenuePoint.y / VB_H) * 100 - 35)}%`,
            }}
          >
            <p className="mb-3 text-sm font-semibold">
              {getTooltipDate(hoveredItem)}
            </p>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-5">
                <span className="flex items-center gap-2 text-gray-300">
                  <span className="h-2 w-2 rounded-full bg-[#7C5CFC]" />
                  Revenue
                </span>

                <span className="font-bold">
                  {currency === "usd"
                    ? fmtUSD(hoveredItem.revenue)
                    : fmtKHR(hoveredItem.revenue)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-5">
                <span className="flex items-center gap-2 text-gray-300">
                  <span className="h-2 w-2 rounded-full bg-green-500" />
                  Users
                </span>

                <span className="font-bold">
                  {fmtNumber(hoveredItem.users)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-5">
                <span className="flex items-center gap-2 text-gray-300">
                  <span className="h-2 w-2 rounded-full bg-amber-500" />
                  Subscriptions
                </span>

                <span className="font-bold">
                  {fmtNumber(hoveredItem.active_subscriptions)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-5">
                <span className="flex items-center gap-2 text-gray-300">
                  <span className="h-2 w-2 rounded-full bg-blue-500" />
                  Payments
                </span>

                <span className="font-bold">
                  {fmtNumber(hoveredItem.payments)}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Invisible Hover Columns */}
        <div className="absolute inset-0 flex">
          {normalizedChartItems.map((_, index) => (
            <div
              key={index}
              className="h-full flex-1"
              onMouseEnter={() => setHoverIdx(index)}
            />
          ))}
        </div>

        {/* X Axis Labels */}
        <div className="mt-8 flex justify-between">
          {xLabels.map((item, index) => (
            <span
              key={item.date ?? item.month ?? item.year ?? index}
              className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-300"
            >
              {item.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
