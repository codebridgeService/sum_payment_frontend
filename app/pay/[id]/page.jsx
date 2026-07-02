"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useParams } from "next/navigation";
import { Noto_Serif_Khmer, Noto_Sans_Khmer } from "next/font/google";

const notoSerifKhmer = Noto_Serif_Khmer({
  subsets: ["khmer"],
  weight: ["600", "700"],
  variable: "--font-display",
});

const notoSansKhmer = Noto_Sans_Khmer({
  subsets: ["khmer"],
  weight: ["400", "500", "600"],
  variable: "--font-body",
});

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "https://botcount.servicefixit.me";

const STATUS_LABELS = {
  pending: { text: "កំពុងរង់ចាំការទូទាត់" },
  paid: { text: "ទូទាត់ជោគជ័យ" },
  success: { text: "ទូទាត់ជោគជ័យ" },
  expired: { text: "QR បានផុតកំណត់ម៉ោង" },
  failed: { text: "ការទូទាត់បរាជ័យ" },
  error: { text: "មានបញ្ហាបច្ចេកទេស" },
};

function normalizeStatus(status) {
  if (status === "paid") return "success";
  return status || "pending";
}

function formatTime(totalSeconds) {
  const s = Math.max(0, Number(totalSeconds) || 0);
  const m = Math.floor(s / 60);
  const sec = s % 60;

  return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

function getRemainingSeconds(expiresAt) {
  if (!expiresAt) return 900;

  const expiresTime = new Date(expiresAt).getTime();

  if (Number.isNaN(expiresTime)) {
    return 900;
  }

  return Math.max(0, Math.floor((expiresTime - Date.now()) / 1000));
}

export default function PayPage() {
  const params = useParams();
  const paymentId = params?.id;

  const [payment, setPayment] = useState(null);
  const [status, setStatus] = useState("loading");
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [errorMsg, setErrorMsg] = useState("");

  const pollRef = useRef(null);
  const tickRef = useRef(null);

  const fetchPayment = useCallback(
    async ({ ignore } = {}) => {
      if (!paymentId) return;

      try {
        const res = await fetch(
          `${API_BASE}/api/v1/khqr/payment-checkout/${paymentId}`,
          {
            cache: "no-store",
            headers: {
              Accept: "application/json",
              "ngrok-skip-browser-warning": "true",
            },
          }
        );

        if (!res.ok) {
          throw new Error("not_found");
        }

        const json = await res.json();
        const payload = json.data || json;

        if (ignore?.()) return;

        const fixedStatus = normalizeStatus(payload.status);

        setPayment(payload);
        setStatus(fixedStatus);

        if (fixedStatus === "success") {
          setSecondsLeft(0);
          return;
        }

        const remaining = getRemainingSeconds(payload.expires_at);

        setSecondsLeft(remaining);

        if (fixedStatus === "pending" && remaining <= 0) {
          setStatus("expired");
        }
      } catch (e) {
        if (ignore?.()) return;

        console.log("Fetch payment error:", e);

        setStatus("error");
        setErrorMsg("មិនអាចផ្ទុកព័ត៌មានទូទាត់បានទេ សូមព្យាយាមម្តងទៀត");
      }
    },
    [paymentId]
  );

  const stopAllTimers = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }

    if (tickRef.current) {
      clearInterval(tickRef.current);
      tickRef.current = null;
    }
  }, []);

  const checkStatus = useCallback(async () => {
    if (!paymentId) return;

    try {
      const res = await fetch(
        `${API_BASE}/api/v1/khqr/payment-checkout/${paymentId}/check`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            "ngrok-skip-browser-warning": "true",
          },
          cache: "no-store",
        }
      );

      const json = await res.json();

      console.log("CHECK MD5 PAYMENT:", json);

      const fixedStatus = normalizeStatus(json.status);

      if (json.success === true && fixedStatus === "success") {
        setStatus("success");

        setPayment((prev) => ({
          ...prev,
          status: "success",
          subscription_id: json.subscription_id,
          bakong_data: json.data || null,
        }));

        setSecondsLeft(0);
        stopAllTimers();

        return;
      }

      if (json.status === "expired") {
        setStatus("expired");
        setSecondsLeft(0);
        stopAllTimers();

        return;
      }

      if (json.status === "failed") {
        setStatus("failed");
        stopAllTimers();

        return;
      }

      /**
       * Keep status pending while Bakong has not found payment yet.
       */
      if (json.success === false && json.status === "pending") {
        setStatus("pending");
      }
    } catch (e) {
      console.log("Check MD5 payment error:", e);
    }
  }, [paymentId, stopAllTimers]);

  useEffect(() => {
    if (!paymentId) return undefined;
  
    let ignore = false;
  
    const loadTimer = setTimeout(() => {
      fetchPayment({ ignore: () => ignore });
    }, 100);
  
    return () => {
      ignore = true;
      clearTimeout(loadTimer);
    };
  }, [paymentId, fetchPayment]);

  /**
   * Real-time payment check.
   * Calls Laravel every 3 seconds.
   * Laravel checks Bakong by MD5 and activates subscription.
   */
  useEffect(() => {
    if (status !== "pending") return undefined;
  
    const firstCheckTimer = setTimeout(() => {
      checkStatus();
    }, 100);
  
    pollRef.current = setInterval(() => {
      checkStatus();
    }, 3000);
  
    return () => {
      clearTimeout(firstCheckTimer);
  
      if (pollRef.current) {
        clearInterval(pollRef.current);
        pollRef.current = null;
      }
    };
  }, [status, checkStatus]);

  /**
   * QR countdown timer.
   */
  useEffect(() => {
    if (status !== "pending") return undefined;

    tickRef.current = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setStatus("expired");

          if (tickRef.current) {
            clearInterval(tickRef.current);
            tickRef.current = null;
          }

          if (pollRef.current) {
            clearInterval(pollRef.current);
            pollRef.current = null;
          }

          return 0;
        }

        return prev - 1;
      });
    }, 1000);

    return () => {
      if (tickRef.current) {
        clearInterval(tickRef.current);
        tickRef.current = null;
      }
    };
  }, [status]);

  if (status === "loading") {
    return (
      <div
        className={`${notoSansKhmer.variable} ${notoSerifKhmer.variable} min-h-screen flex items-center justify-center bg-[#FAF7F0]`}
      >
        <p className="font-[family-name:var(--font-body)] text-[#0F2A4A]/60 text-sm">
          កំពុងផ្ទុក...
        </p>
      </div>
    );
  }

  if (status === "error" || !payment) {
    return (
      <div
        className={`${notoSansKhmer.variable} ${notoSerifKhmer.variable} min-h-screen flex items-center justify-center bg-[#FAF7F0] px-6`}
      >
        <div className="text-center max-w-xs">
          <p className="font-[family-name:var(--font-body)] text-[#C24141] font-medium mb-3">
            {errorMsg || "មានបញ្ហាបច្ចេកទេស"}
          </p>

          <a
            href="https://t.me/Seng_Horng9"
            className="font-[family-name:var(--font-body)] inline-block text-sm text-white bg-[#0F2A4A] px-5 py-2.5 rounded-full"
          >
            ទំនាក់ទំនង Admin
          </a>
        </div>
      </div>
    );
  }

  const currentLabel = STATUS_LABELS[status] || STATUS_LABELS.pending;
  const amount = Number(payment.amount || 0);

  const amountDisplay =
    payment.currency === "KHR"
      ? `៛${amount.toLocaleString("en-US")}`
      : `$${amount.toFixed(2)}`;

  const totalSeconds = Number(payment.duration_seconds || 900);

  const progressPct = Math.min(
    100,
    Math.max(0, (secondsLeft / totalSeconds) * 100)
  );

  const qrImageUrl =
    payment.qr_image_url || payment.qr_image || payment.qr_image_base64 || null;

  return (
    <div
      className={`${notoSansKhmer.variable} ${notoSerifKhmer.variable} min-h-screen bg-[#FAF7F0] flex items-center justify-center px-4 py-10`}
    >
      <div className="w-full max-w-sm rounded-[28px] bg-white shadow-[0_20px_60px_-15px_rgba(15,42,74,0.35)] overflow-hidden border border-[#0F2A4A]/10">
        <div className="bg-[#0F2A4A] px-6 pt-6 pb-8 text-center">
          <p className="font-[family-name:var(--font-body)] text-[#D4A72C] text-xs tracking-[0.2em] uppercase mb-1">
            KHQR &middot; {payment.merchant_name || "ការទូទាត់"}
          </p>

          <p className="font-[family-name:var(--font-body)] text-white/70 text-sm mb-4">
            {payment.package_name || "កញ្ចប់សេវា"}
          </p>

          <p className="font-[family-name:var(--font-display)] text-white text-5xl font-bold tracking-tight">
            {amountDisplay}
          </p>
        </div>

        <div className="relative h-4 bg-[#0F2A4A]">
          <div className="absolute -left-3 top-0 w-6 h-6 rounded-full bg-[#FAF7F0]" />
          <div className="absolute -right-3 top-0 w-6 h-6 rounded-full bg-[#FAF7F0]" />
          <div className="absolute inset-x-6 top-1/2 -translate-y-1/2 border-t border-dashed border-white/30" />
        </div>

        <div className="px-6 pt-6 pb-7">
          {status === "success" ? (
            <div className="text-center py-6">
              <div className="mx-auto mb-4 w-16 h-16 rounded-full bg-[#2F8F5B]/10 flex items-center justify-center">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M5 13l4 4L19 7"
                    stroke="#2F8F5B"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>

              <p className="font-[family-name:var(--font-body)] text-[#2F8F5B] font-semibold text-lg mb-1">
                ទូទាត់ជោគជ័យ!
              </p>

              <p className="font-[family-name:var(--font-body)] text-[#0F2A4A]/60 text-sm">
                កញ្ចប់សេវារបស់អ្នកត្រូវបានបើកដំណើរការ
              </p>

              {payment.subscription_id ? (
                <p className="font-[family-name:var(--font-body)] text-[#0F2A4A]/40 text-xs mt-3 break-all">
                  Subscription: {payment.subscription_id}
                </p>
              ) : null}
            </div>
          ) : status === "expired" ? (
            <div className="text-center py-6">
              <div className="mx-auto mb-4 w-16 h-16 rounded-full bg-[#C24141]/10 flex items-center justify-center">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M12 8v5m0 3.5h.01M12 3l9 16H3L12 3z"
                    stroke="#C24141"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>

              <p className="font-[family-name:var(--font-body)] text-[#C24141] font-semibold text-lg mb-1">
                QR បានផុតកំណត់ម៉ោង
              </p>

              <p className="font-[family-name:var(--font-body)] text-[#0F2A4A]/60 text-sm mb-4">
                សូមទាក់ទង Admin ដើម្បីទទួលបាន QR ថ្មី
              </p>

              <a
                href="https://t.me/Seng_Horng9"
                className="font-[family-name:var(--font-body)] inline-block text-sm text-white bg-[#0F2A4A] px-5 py-2.5 rounded-full"
              >
                ទំនាក់ទំនង Admin
              </a>
            </div>
          ) : status === "failed" ? (
            <div className="text-center py-6">
              <div className="mx-auto mb-4 w-16 h-16 rounded-full bg-[#C24141]/10 flex items-center justify-center">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M6 6l12 12M18 6L6 18"
                    stroke="#C24141"
                    strokeWidth="2.3"
                    strokeLinecap="round"
                  />
                </svg>
              </div>

              <p className="font-[family-name:var(--font-body)] text-[#C24141] font-semibold text-lg mb-1">
                ការទូទាត់បរាជ័យ
              </p>

              <p className="font-[family-name:var(--font-body)] text-[#0F2A4A]/60 text-sm mb-4">
                សូមព្យាយាមម្តងទៀត ឬទាក់ទង Admin
              </p>

              <a
                href="https://t.me/Seng_Horng9"
                className="font-[family-name:var(--font-body)] inline-block text-sm text-white bg-[#0F2A4A] px-5 py-2.5 rounded-full"
              >
                ទំនាក់ទំនង Admin
              </a>
            </div>
          ) : (
            <>
              <div className="flex justify-center mb-5">
                <div className="p-3 bg-white border border-[#0F2A4A]/10 rounded-2xl shadow-sm">
                  {qrImageUrl ? (
                    <img
                      src={qrImageUrl}
                      alt="KHQR code"
                      className="w-56 h-56 object-contain"
                    />
                  ) : (
                    <div className="w-56 h-56 flex items-center justify-center text-[#0F2A4A]/30 text-xs font-[family-name:var(--font-body)] text-center px-4">
                      QR មិនមាន
                    </div>
                  )}
                </div>
              </div>

              <p className="font-[family-name:var(--font-body)] text-center text-sm text-[#0F2A4A]/70 mb-5">
                សូមស្កេន QR ដើម្បីទូទាត់តាមរយៈកម្មវិធីធនាគាររបស់អ្នក
              </p>

              <div className="mb-1">
                <div className="h-1.5 rounded-full bg-[#0F2A4A]/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#D4A72C] transition-all duration-1000 ease-linear"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="font-[family-name:var(--font-body)] text-xs text-[#0F2A4A]/50">
                  {currentLabel.text}
                </span>

                <span className="font-[family-name:var(--font-body)] text-sm font-semibold tabular-nums text-[#0F2A4A]">
                  {formatTime(secondsLeft)}
                </span>
              </div>

              <p className="font-[family-name:var(--font-body)] text-center text-[11px] text-[#0F2A4A]/35 mt-3">
                កំពុងពិនិត្យការទូទាត់ដោយស្វ័យប្រវត្តិ...
              </p>
            </>
          )}
        </div>

        <div className="border-t border-[#0F2A4A]/10 px-6 py-4 flex items-center justify-between">
          <span className="font-[family-name:var(--font-body)] text-[11px] text-[#0F2A4A]/40">
            លេខវិក្កយបត្រ &middot;{" "}
            {payment.invoice_no ||
              payment.external_transaction_id ||
              paymentId?.slice(0, 8)}
          </span>

          <a
            href="https://t.me/Seng_Horng9"
            className="font-[family-name:var(--font-body)] text-[11px] text-[#0F2A4A]/50 underline underline-offset-2"
          >
            ជំនួយ
          </a>
        </div>
      </div>
    </div>
  );
}