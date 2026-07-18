import api from "@/lib/api";

const BASE_URL = "/api/admin/transactions";

export const packageTransactionService = {
  /**
   * Get transactions
   *
   * Examples:
   * getTransactions()
   *
   * getTransactions({
   *   status: "paid",
   *   gateway: "aba_payway",
   *   period: "month",
   *   page: 1,
   *   per_page: 20,
   * })
   */
  async getTransactions(params = {}) {
    const response = await api.get(BASE_URL, {
      params,
    });

    return response.data;
  },

  /**
   * Get latest paid transactions
   */
  async getRecentPayments(limit = 5) {
    const response = await api.get(BASE_URL, {
      params: {
        status: "paid",
        per_page: limit,
      },
    });

    return response.data;
  },

  /**
   * Get transaction statistics
   */
  async getStats(params = {}) {
    const response = await api.get(`${BASE_URL}/stats`, {
      params,
    });

    return response.data;
  },

  /**
   * Get one transaction
   */
  async getTransaction(id) {
    if (!id) {
      throw new Error("Transaction ID is required.");
    }

    const response = await api.get(`${BASE_URL}/${id}`);

    return response.data;
  },

  /**
   * Expire pending transaction
   */
  async expireTransaction(id) {
    if (!id) {
      throw new Error("Transaction ID is required.");
    }

    const response = await api.patch(`${BASE_URL}/expire`, {
      id,
    });

    return response.data;
  },
};
