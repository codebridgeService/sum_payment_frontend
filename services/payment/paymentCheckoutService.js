// src/services/paymentCheckoutService.js

import api from "@/lib/api";

export const paymentCheckoutService = {
  // Get payment checkout detail
  getOne: (paymentId) => {
    if (!paymentId) {
      throw new Error("Payment ID is required");
    }

    return api.get(`/api/v1/khqr/payment-checkout/${paymentId}`);
  },

  // Check payment status
  check: (paymentId) => {
    if (!paymentId) {
      throw new Error("Payment ID is required");
    }

    return api.post(`/api/v1/khqr/payment-checkout/${paymentId}/check`, {});
  },
};
