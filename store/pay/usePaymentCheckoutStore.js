// src/store/pay/usePaymentCheckoutStore.js

import { create } from "zustand";

import { getApiErrorMessage } from "@/helpers/apiError";
import {
  normalizePaymentStatus,
  getRemainingSeconds,
} from "@/helpers/paymentStatus";
import { paymentCheckoutService } from "@/services/payment/paymentCheckoutService";

/**
 * Unwrap Bakong response no matter how deep it's nested.
 * Handles:
 *  { data: { responseCode, data: {txn} }, status, success }
 *  { responseCode, data: {txn} }
 */
function extractBakong(json) {
  if (!json) return { bakong: null, txn: null };

  // find the level that has responseCode
  const bakong =
    json.responseCode !== undefined
      ? json
      : json.data?.responseCode !== undefined
      ? json.data
      : json.data?.data?.responseCode !== undefined
      ? json.data.data
      : null;

  const txn = bakong?.data || null;

  return { bakong, txn };
}

/**
 * Bakong MD5 check:
 *  responseCode 0 + txn.hash  => PAID
 *  responseCode 1             => transaction not found yet => PENDING
 */
function isBakongPaid(json) {
  const { bakong, txn } = extractBakong(json);

  if (!bakong) return false;

  return (
    Number(bakong.responseCode) === 0 &&
    !!(txn?.hash || txn?.acknowledgedDateMs || txn?.externalRef)
  );
}

function findSubscriptionId(json, fallback) {
  return (
    json?.subscription_id ||
    json?.data?.subscription_id ||
    json?.data?.data?.subscription_id ||
    fallback ||
    null
  );
}

export const usePaymentCheckoutStore = create((set, get) => ({
  payment: null,
  status: "loading",
  secondsLeft: 0,
  errorMsg: "",
  successHandled: false,

  resetPaymentCheckout: () => {
    set({
      payment: null,
      status: "loading",
      secondsLeft: 0,
      errorMsg: "",
      successHandled: false,
    });
  },

  setStatus: (status) => set({ status }),

  setSecondsLeft: (secondsLeft) =>
    set({ secondsLeft: Math.max(0, Number(secondsLeft) || 0) }),

  decreaseSecondsLeft: () =>
    set({ secondsLeft: Math.max(0, get().secondsLeft - 1) }),

  fetchPayment: async (paymentId) => {
    if (!paymentId) return null;

    try {
      const res = await paymentCheckoutService.getOne(paymentId);
      const payload = res.data?.data || res.data;

      const fixedStatus = normalizePaymentStatus(payload?.status);
      const remaining = getRemainingSeconds(payload?.expires_at);

      // Never downgrade a success that's already shown
      if (get().successHandled) {
        set((state) => ({
          payment: { ...payload, ...state.payment, status: "success" },
          status: "success",
          secondsLeft: 0,
        }));
        return payload;
      }

      set({
        payment: payload,
        status:
          fixedStatus === "pending" && remaining <= 0 ? "expired" : fixedStatus,
        secondsLeft: fixedStatus === "success" ? 0 : remaining,
        errorMsg: "",
      });

      return payload;
    } catch (error) {
      console.log("Fetch payment error:", error);

      set({
        status: "error",
        errorMsg: getApiErrorMessage(
          error,
          "មិនអាចផ្ទុកព័ត៌មានទូទាត់បានទេ សូមព្យាយាមម្តងទៀត"
        ),
      });

      return null;
    }
  },

  checkPaymentStatus: async (paymentId) => {
    if (!paymentId || get().successHandled) return null;

    try {
      const res = await paymentCheckoutService.check(paymentId);
      const json = res.data?.data || res.data;

      // 1. Bakong says paid (responseCode 0 + real transaction)
      if (isBakongPaid(json)) {
        return await get().handlePaymentSuccess(paymentId, json);
      }

      // 2. Backend may also send a normalized payment status string
      const rawStatus =
        typeof json?.status === "string" ? json.status : json?.data?.status;
      const fixedStatus =
        typeof rawStatus === "string" ? normalizePaymentStatus(rawStatus) : null;

      if (fixedStatus === "success") {
        return await get().handlePaymentSuccess(paymentId, json);
      }

      if (fixedStatus === "expired") {
        set({ status: "expired", secondsLeft: 0 });
        return json;
      }

      if (fixedStatus === "failed") {
        set({ status: "failed" });
        return json;
      }

      // 3. responseCode 1 / anything else => still pending, do nothing
      return json;
    } catch (error) {
      console.log("Check MD5 payment error:", error);
      return null;
    }
  },

  checkStatus: async (paymentId) => get().checkPaymentStatus(paymentId),

  handlePaymentSuccess: async (paymentId, json) => {
    if (get().successHandled) return null;

    const previousPayment = get().payment;
    const { txn } = extractBakong(json);

    set({
      successHandled: true,
      status: "success",
      secondsLeft: 0,
      payment: {
        ...previousPayment,
        status: "success",
        subscription_id: findSubscriptionId(
          json,
          previousPayment?.subscription_id
        ),
        bakong_data: txn,
      },
    });

    // Refresh details (subscription_id created by backend after webhook)
    await get().fetchPayment(paymentId);

    return { ...json, __paid: true };
  },
}));