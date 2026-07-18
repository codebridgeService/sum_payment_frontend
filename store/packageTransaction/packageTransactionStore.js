import { packageTransactionService } from "@/services/packageTransaction/packageTransactionService";
import { create } from "zustand";



const DEFAULT_FILTERS = {
  status: "",
  gateway: "",
  period: "",
  user_id: "",
  package_id: "",
  date_from: "",
  date_to: "",
  search: "",
  page: 1,
  per_page: 20,
};

const getErrorMessage = (error) => {
  return (
    error?.response?.data?.message || error?.message || "Something went wrong."
  );
};

export const usePackageTransactionStore = create((set, get) => ({
  /*
    |--------------------------------------------------------------------------
    | State
    |--------------------------------------------------------------------------
    */

  transactions: [],

  recentPayments: [],

  stats: null,

  selectedTransaction: null,

  meta: {
    current_page: 1,
    last_page: 1,
    per_page: 20,
    total: 0,
    from: null,
    to: null,
    has_more_pages: false,
  },

  filters: {
    ...DEFAULT_FILTERS,
  },

  loading: false,

  recentLoading: false,

  statsLoading: false,

  detailLoading: false,

  actionLoading: false,

  error: null,

  recentError: null,

  /*
    |--------------------------------------------------------------------------
    | Fetch transaction list
    |--------------------------------------------------------------------------
    */

  fetchTransactions: async (customFilters = {}) => {
    const currentFilters = get().filters;

    const filters = {
      ...currentFilters,
      ...customFilters,
    };

    set({
      loading: true,
      error: null,
    });

    try {
      /*
        |--------------------------------------------------------------------------
        | Remove empty parameters
        |--------------------------------------------------------------------------
        */

      const params = Object.fromEntries(
        Object.entries(filters).filter(
          ([, value]) => value !== "" && value !== null && value !== undefined
        )
      );

      const response = await packageTransactionService.getTransactions(params);

      set({
        transactions: response?.data ?? [],

        meta: response?.meta ?? {
          current_page: 1,
          last_page: 1,
          per_page: filters.per_page ?? 20,
          total: 0,
          from: null,
          to: null,
          has_more_pages: false,
        },

        filters,

        loading: false,
      });

      return response;
    } catch (error) {
      set({
        loading: false,
        error: getErrorMessage(error),
      });

      throw error;
    }
  },

  /*
    |--------------------------------------------------------------------------
    | Fetch recent paid transactions
    |--------------------------------------------------------------------------
    */

  fetchRecentPayments: async (limit = 5) => {
    set({
      recentLoading: true,
      recentError: null,
    });

    try {
      const response = await packageTransactionService.getRecentPayments(limit);

      set({
        recentPayments: response?.data ?? [],

        recentLoading: false,
      });

      return response?.data ?? [];
    } catch (error) {
      set({
        recentLoading: false,

        recentError: getErrorMessage(error),
      });

      return [];
    }
  },

  /*
    |--------------------------------------------------------------------------
    | Fetch transaction stats
    |--------------------------------------------------------------------------
    */

  fetchStats: async (params = {}) => {
    set({
      statsLoading: true,
      error: null,
    });

    try {
      const response = await packageTransactionService.getStats(params);

      set({
        stats: response?.data ?? null,

        statsLoading: false,
      });

      return response?.data ?? null;
    } catch (error) {
      set({
        statsLoading: false,
        error: getErrorMessage(error),
      });

      throw error;
    }
  },

  /*
    |--------------------------------------------------------------------------
    | Fetch one transaction
    |--------------------------------------------------------------------------
    */

  fetchTransaction: async (id) => {
    set({
      detailLoading: true,
      error: null,
    });

    try {
      const response = await packageTransactionService.getTransaction(id);

      set({
        selectedTransaction: response?.data ?? null,

        detailLoading: false,
      });

      return response?.data ?? null;
    } catch (error) {
      set({
        detailLoading: false,
        error: getErrorMessage(error),
      });

      throw error;
    }
  },

  /*
    |--------------------------------------------------------------------------
    | Expire transaction
    |--------------------------------------------------------------------------
    */

  expireTransaction: async (id) => {
    set({
      actionLoading: true,
      error: null,
    });

    try {
      const response = await packageTransactionService.expireTransaction(id);

      const updatedStatus = response?.data?.status ?? "expired";

      /*
        |--------------------------------------------------------------------------
        | Update transaction list locally
        |--------------------------------------------------------------------------
        */

      set((state) => ({
        transactions: state.transactions.map((transaction) =>
          transaction.packageTransactionsID === id
            ? {
                ...transaction,
                status: updatedStatus,
              }
            : transaction
        ),

        recentPayments: state.recentPayments.filter(
          (transaction) => transaction.packageTransactionsID !== id
        ),

        selectedTransaction:
          state.selectedTransaction?.packageTransactionsID === id
            ? {
                ...state.selectedTransaction,
                status: updatedStatus,
              }
            : state.selectedTransaction,

        actionLoading: false,
      }));

      return response;
    } catch (error) {
      set({
        actionLoading: false,
        error: getErrorMessage(error),
      });

      throw error;
    }
  },

  /*
    |--------------------------------------------------------------------------
    | Filters
    |--------------------------------------------------------------------------
    */

  setFilter: (key, value) => {
    set((state) => ({
      filters: {
        ...state.filters,

        [key]: value,

        /*
          | Reset pagination when filtering.
          */
        ...(key !== "page"
          ? {
              page: 1,
            }
          : {}),
      },
    }));
  },

  setFilters: (filters) => {
    set((state) => ({
      filters: {
        ...state.filters,
        ...filters,
      },
    }));
  },

  resetFilters: () => {
    set({
      filters: {
        ...DEFAULT_FILTERS,
      },
    });
  },

  /*
    |--------------------------------------------------------------------------
    | Selected transaction
    |--------------------------------------------------------------------------
    */

  clearSelectedTransaction: () => {
    set({
      selectedTransaction: null,
    });
  },

  /*
    |--------------------------------------------------------------------------
    | Clear errors
    |--------------------------------------------------------------------------
    */

  clearError: () => {
    set({
      error: null,
      recentError: null,
    });
  },
}));
