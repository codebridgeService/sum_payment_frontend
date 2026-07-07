// src/helpers/paymentStatus.js

export function normalizePaymentStatus(status) {
    if (status === "paid") return "success";
    return status || "pending";
  }
  
  export function getRemainingSeconds(expiresAt, fallbackSeconds = 900) {
    if (!expiresAt) return fallbackSeconds;
  
    const expiresTime = new Date(expiresAt).getTime();
  
    if (Number.isNaN(expiresTime)) {
      return fallbackSeconds;
    }
  
    return Math.max(0, Math.floor((expiresTime - Date.now()) / 1000));
  }
  
  export function isFinalPaymentStatus(status) {
    return ["success", "paid", "expired", "failed"].includes(status);
  }
  
  export function getPaymentResultStatus(result) {
    return result?.status || result?.data?.status || null;
  }