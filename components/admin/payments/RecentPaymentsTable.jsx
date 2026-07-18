"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { usePackageTransactionStore } from "@/store/packageTransaction/packageTransactionStore";

const formatAmount = (amount, currency) => {
  const value = Number(amount) || 0;

  if (currency?.toUpperCase() === "KHR") {
    return `៛ ${new Intl.NumberFormat("en-US").format(value)}`;
  }

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(value);
};

const formatDate = (date) => {
  if (!date) {
    return "-";
  }

  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date));
};

function TableHeading({ children }) {
  return (
    <th className="whitespace-nowrap px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-gray-400">
      {children}
    </th>
  );
}

function TableCell({ children }) {
  return (
    <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
      {children}
    </td>
  );
}

function StatusBadge({ status }) {
  const normalizedStatus = status?.toLowerCase();

  const styles = {
    paid: "bg-green-50 text-green-600",
    success: "bg-green-50 text-green-600",
    completed: "bg-green-50 text-green-600",

    pending: "bg-yellow-50 text-yellow-600",

    expired: "bg-gray-100 text-gray-500",

    failed: "bg-red-50 text-red-600",
  };

  const className = styles[normalizedStatus] ?? "bg-gray-100 text-gray-500";

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${className}`}
    >
      {normalizedStatus ?? "unknown"}
    </span>
  );
}

export default function RecentPaymentsTable() {
  const router = useRouter();

  const recentPayments = usePackageTransactionStore(
    (state) => state.recentPayments
  );

  const recentLoading = usePackageTransactionStore(
    (state) => state.recentLoading
  );

  const recentError = usePackageTransactionStore((state) => state.recentError);

  const fetchRecentPayments = usePackageTransactionStore(
    (state) => state.fetchRecentPayments
  );

  useEffect(() => {
    fetchRecentPayments(5);
  }, [fetchRecentPayments]);

  return (
    <section className="overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-gray-100 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-gray-900">Recent Payments</h2>

          <p className="mt-1 text-sm text-gray-500">
            Latest payment transactions
          </p>
        </div>

        <button
          type="button"
          onClick={() => router.push("/admin/payments")}
          className="text-sm font-semibold text-[#7C5CFC] transition hover:underline"
        >
          View all payments
        </button>
      </div>

      {/* Loading */}
      {recentLoading && (
        <div className="space-y-3 p-6">
          {[1, 2, 3, 4, 5].map((item) => (
            <div
              key={item}
              className="h-14 animate-pulse rounded-xl bg-gray-50"
            />
          ))}
        </div>
      )}

      {/* Error */}
      {!recentLoading && recentError && (
        <div className="p-6">
          <div className="rounded-2xl bg-red-50 p-4 text-sm text-red-500">
            {recentError}
          </div>
        </div>
      )}

      {/* Empty */}
      {!recentLoading && !recentError && recentPayments.length === 0 && (
        <div className="p-12 text-center">
          <p className="text-sm font-medium text-gray-400">
            No recent payments found.
          </p>
        </div>
      )}

      {/* Table */}
      {!recentLoading && !recentError && recentPayments.length > 0 && (
        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead className="bg-gray-50/50">
              <tr>
                <TableHeading>Payment ID</TableHeading>
                <TableHeading>Customer</TableHeading>
                <TableHeading>Package</TableHeading>
                <TableHeading>Amount</TableHeading>
                <TableHeading>Status</TableHeading>
                <TableHeading>Date</TableHeading>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {recentPayments.map((payment) => {
                const customerName =
                  [payment.user?.first_name, payment.user?.last_name]
                    .filter(Boolean)
                    .join(" ") ||
                  payment.user?.telegram_username ||
                  payment.user?.email ||
                  "Unknown customer";

                return (
                  <tr
                    key={payment.packageTransactionsID}
                    className="cursor-pointer transition hover:bg-gray-50/50"
                    onClick={() =>
                      router.push(
                        `/admin/payments/${payment.packageTransactionsID}`
                      )
                    }
                  >
                    {/* Payment ID */}
                    <TableCell>
                      <span className="block max-w-[160px] truncate font-semibold text-gray-900">
                        {payment.merchant_ref_no ??
                          payment.external_transaction_id ??
                          payment.aba_tran_id ??
                          payment.packageTransactionsID}
                      </span>
                    </TableCell>

                    {/* Customer */}
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#7C5CFC]/10 text-xs font-bold text-[#7C5CFC]">
                          {customerName.charAt(0).toUpperCase()}
                        </div>

                        <div>
                          <p className="font-medium text-gray-900">
                            {customerName}
                          </p>

                          {payment.user?.email && (
                            <p className="mt-0.5 text-xs text-gray-400">
                              {payment.user.email}
                            </p>
                          )}
                        </div>
                      </div>
                    </TableCell>

                    {/* Package */}
                    <TableCell>
                      <span className="font-medium text-gray-700">
                        {payment.package?.name ?? "Unknown package"}
                      </span>
                    </TableCell>

                    {/* Amount */}
                    <TableCell>
                      <span className="font-semibold text-gray-900">
                        {formatAmount(payment.amount, payment.currency)}
                      </span>
                    </TableCell>

                    {/* Status */}
                    <TableCell>
                      <StatusBadge status={payment.status} />
                    </TableCell>

                    {/* Date */}
                    <TableCell>
                      {formatDate(payment.paid_at ?? payment.created_at)}
                    </TableCell>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
