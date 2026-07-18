// store/system/systemStatusStore.js

import { create } from "zustand";

import { getEcho } from "@/lib/echo";
import { getApiErrorMessage } from "@/helpers/apiError";
import { fetchSystemStatus } from "@/services/system/systemStatusService";

/*
|--------------------------------------------------------------------------
| Module-level realtime state
|--------------------------------------------------------------------------
*/
let subscribed = false;
let subscriberCount = 0;
let connectionHandler = null;
let fallbackTimer = null;

/*
|--------------------------------------------------------------------------
| Fallback polling interval
|--------------------------------------------------------------------------
|
| Used only when Reverb/WebSocket is unavailable.
|
*/
const FALLBACK_POLL_INTERVAL = 15000;

/*
|--------------------------------------------------------------------------
| Stop HTTP fallback polling
|--------------------------------------------------------------------------
*/
function stopFallbackPolling() {
  if (!fallbackTimer) {
    return;
  }

  clearInterval(fallbackTimer);

  fallbackTimer = null;
}

/*
|--------------------------------------------------------------------------
| System Status Store
|--------------------------------------------------------------------------
*/
export const useSystemStatusStore = create((set, get) => ({
  /*
  |--------------------------------------------------------------------------
  | State
  |--------------------------------------------------------------------------
  */
  status: null,

  loading: false,

  error: null,

  connected: false,

  connectionState: "disconnected",

  lastUpdatedAt: null,

  lastChanges: [],

  /*
  |--------------------------------------------------------------------------
  | Load initial HTTP snapshot
  |--------------------------------------------------------------------------
  */
  async loadStatus(options = {}) {
    const silent = options.silent === true;

    if (!silent) {
      set({
        loading: true,
        error: null,
      });
    }

    try {
      const data = await fetchSystemStatus();

      console.log("📊 System status snapshot:", data);

      set({
        status: data,

        loading: false,

        error: null,

        lastUpdatedAt: Date.now(),
      });
    } catch (error) {
      console.error("❌ Failed to load system status:", error);

      set({
        loading: false,

        error: getApiErrorMessage(error, "មិនអាចទាញយកស្ថានភាពប្រព័ន្ធបានទេ"),
      });
    }
  },

  /*
  |--------------------------------------------------------------------------
  | Start realtime monitoring
  |--------------------------------------------------------------------------
  */
  startRealtime() {
    /*
    |--------------------------------------------------------------------------
    | Track how many components are using this subscription
    |--------------------------------------------------------------------------
    |
    | Example:
    |
    | AdminDashboardPage
    | SystemOverviewCard
    |
    | Both can call startRealtime() safely.
    |
    */
    subscriberCount += 1;

    /*
    |--------------------------------------------------------------------------
    | Load initial HTTP snapshot
    |--------------------------------------------------------------------------
    */
    if (!get().status) {
      get().loadStatus();
    }

    /*
    |--------------------------------------------------------------------------
    | Already subscribed
    |--------------------------------------------------------------------------
    */
    if (subscribed) {
      return;
    }

    /*
    |--------------------------------------------------------------------------
    | Get Laravel Echo instance
    |--------------------------------------------------------------------------
    */
    const echo = getEcho();

    if (!echo) {
      subscriberCount = Math.max(0, subscriberCount - 1);

      return;
    }

    /*
    |--------------------------------------------------------------------------
    | Subscribe to private system status channel
    |--------------------------------------------------------------------------
    */
    echo
      .private("system.status")

      /*
      |--------------------------------------------------------------------------
      | Subscription successful
      |--------------------------------------------------------------------------
      */
      .subscribed(() => {
        console.log("✅ Subscribed to private-system.status");
      })

      /*
      |--------------------------------------------------------------------------
      | Subscription/authentication error
      |--------------------------------------------------------------------------
      */
      .error((error) => {
        console.error("❌ System status channel error:", error);
      })

      /*
      |--------------------------------------------------------------------------
      | Receive realtime system status updates
      |--------------------------------------------------------------------------
      */
      .listen(".status.updated", (payload) => {
        console.log("📡 STATUS UPDATED:", payload);

        const changes = Array.isArray(payload?.changes) ? payload.changes : [];

        set((state) => ({
          status: {
            ...state.status,
            ...payload,

            services: {
              ...state.status?.services,
              ...payload?.services,

              bot: {
                ...state.status?.services?.bot,
                ...payload?.services?.bot,

                groups: {
                  ...state.status?.services?.bot?.groups,
                  ...payload?.services?.bot?.groups,
                },
              },
            },
          },

          loading: false,
          error: null,
          lastChanges: changes,
          lastUpdatedAt: Date.now(),
        }));
      });

    /*
    |--------------------------------------------------------------------------
    | Reverb / Pusher connection
    |--------------------------------------------------------------------------
    */
    const connection = echo.connector?.pusher?.connection;

    if (connection) {
      /*
      |--------------------------------------------------------------------------
      | Save current connection state immediately
      |--------------------------------------------------------------------------
      */
      set({
        connected: connection.state === "connected",

        connectionState: connection.state ?? "disconnected",
      });

      /*
      |--------------------------------------------------------------------------
      | Listen for WebSocket connection changes
      |--------------------------------------------------------------------------
      */
      connectionHandler = ({ current, previous }) => {
        console.log(`🔌 Reverb: ${previous} → ${current}`);

        set({
          connected: current === "connected",

          connectionState: current,
        });

        /*
        |--------------------------------------------------------------------------
        | Connected / reconnected
        |--------------------------------------------------------------------------
        */
        if (current === "connected") {
          console.log("🟢 Reverb connected");

          /*
          |--------------------------------------------------------------------------
          | Stop HTTP fallback
          |--------------------------------------------------------------------------
          */
          stopFallbackPolling();

          /*
          |--------------------------------------------------------------------------
          | Reload latest snapshot
          |--------------------------------------------------------------------------
          |
          | Events may have been missed while disconnected.
          |
          */
          get().loadStatus({
            silent: true,
          });

          return;
        }

        /*
        |--------------------------------------------------------------------------
        | Reverb unavailable
        |--------------------------------------------------------------------------
        */
        if (
          current === "disconnected" ||
          current === "failed" ||
          current === "unavailable"
        ) {
          console.warn(
            "🟡 Realtime unavailable. Starting HTTP fallback polling."
          );

          /*
          |--------------------------------------------------------------------------
          | Prevent multiple fallback timers
          |--------------------------------------------------------------------------
          */
          if (!fallbackTimer) {
            fallbackTimer = setInterval(() => {
              get().loadStatus({
                silent: true,
              });
            }, FALLBACK_POLL_INTERVAL);
          }
        }
      };

      /*
      |--------------------------------------------------------------------------
      | Bind connection state listener
      |--------------------------------------------------------------------------
      */
      connection.bind("state_change", connectionHandler);
    }

    /*
    |--------------------------------------------------------------------------
    | Mark subscription as active
    |--------------------------------------------------------------------------
    */
    subscribed = true;
  },

  /*
  |--------------------------------------------------------------------------
  | Stop realtime monitoring
  |--------------------------------------------------------------------------
  */
  stopRealtime() {
    /*
    |--------------------------------------------------------------------------
    | Decrease active component count
    |--------------------------------------------------------------------------
    */
    subscriberCount = Math.max(0, subscriberCount - 1);

    /*
    |--------------------------------------------------------------------------
    | Another component still needs realtime
    |--------------------------------------------------------------------------
    */
    if (subscriberCount > 0) {
      return;
    }

    const echo = getEcho();

    /*
    |--------------------------------------------------------------------------
    | Leave channel
    |--------------------------------------------------------------------------
    */
    if (echo && subscribed) {
      const connection = echo.connector?.pusher?.connection;

      /*
      |--------------------------------------------------------------------------
      | Remove connection listener
      |--------------------------------------------------------------------------
      */
      if (connection && connectionHandler) {
        connection.unbind("state_change", connectionHandler);
      }

      /*
      |--------------------------------------------------------------------------
      | Leave private channel
      |--------------------------------------------------------------------------
      */
      echo.leave("system.status");

      console.log("🔌 Left private-system.status");
    }

    /*
    |--------------------------------------------------------------------------
    | Stop fallback polling
    |--------------------------------------------------------------------------
    */
    stopFallbackPolling();

    /*
    |--------------------------------------------------------------------------
    | Reset realtime connection variables
    |--------------------------------------------------------------------------
    */
    connectionHandler = null;

    subscribed = false;

    set({
      connected: false,

      connectionState: "disconnected",
    });
  },

  /*
  |--------------------------------------------------------------------------
  | Reset complete store
  |--------------------------------------------------------------------------
  */
  reset() {
    const echo = getEcho();

    /*
    |--------------------------------------------------------------------------
    | Remove current realtime subscription
    |--------------------------------------------------------------------------
    */
    if (echo && subscribed) {
      const connection = echo.connector?.pusher?.connection;

      /*
      |--------------------------------------------------------------------------
      | Remove connection handler
      |--------------------------------------------------------------------------
      */
      if (connection && connectionHandler) {
        connection.unbind("state_change", connectionHandler);
      }

      /*
      |--------------------------------------------------------------------------
      | Leave Reverb channel
      |--------------------------------------------------------------------------
      */
      echo.leave("system.status");
    }

    /*
    |--------------------------------------------------------------------------
    | Stop HTTP fallback
    |--------------------------------------------------------------------------
    */
    stopFallbackPolling();

    /*
    |--------------------------------------------------------------------------
    | Reset module-level variables
    |--------------------------------------------------------------------------
    */
    subscriberCount = 0;

    connectionHandler = null;

    subscribed = false;

    /*
    |--------------------------------------------------------------------------
    | Reset Zustand state
    |--------------------------------------------------------------------------
    */
    set({
      status: null,

      loading: false,

      error: null,

      connected: false,

      connectionState: "disconnected",

      lastUpdatedAt: null,

      lastChanges: [],
    });
  },
}));
