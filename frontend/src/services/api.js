import axios from 'axios';

// Centralized Axios instance pointing to Spring Boot backend
const normalizeApiBaseUrl = (rawUrl) => {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return 'http://localhost:8080/api';
  }
  let url = rawUrl.trim().replace(/\/+$/, '');
  if (!url.endsWith('/api')) {
    url = `${url}/api`;
  }
  return url;
};

const API_BASE_URL = normalizeApiBaseUrl(import.meta.env.VITE_API_BASE_URL);
const IS_LOCAL_BACKEND = /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(API_BASE_URL);

// Render free tier can take ~50-90s to cold-start after inactivity
const REQUEST_TIMEOUT_MS = 90000;
const WAKEUP_MAX_WAIT_MS = IS_LOCAL_BACKEND ? 15000 : 120000;
const WAKEUP_ATTEMPT_TIMEOUT_MS = IS_LOCAL_BACKEND ? 5000 : 45000;
const WAKEUP_POLL_INTERVAL_MS = 2500;
const WARM_CACHE_WINDOW_MS = 10 * 60 * 1000; // 10 minutes

let lastBackendOkAt = null;
let inFlightWakeUpPromise = null;
let backendStatus = {
  status: 'IDLE', // 'IDLE' | 'WAKING' | 'READY' | 'ERROR'
  startedAt: null,
  elapsedSeconds: 0,
  attempt: 0,
  lastOkAt: null
};

const statusListeners = new Set();

const notifyStatusListeners = () => {
  const snapshot = { ...backendStatus };
  statusListeners.forEach((listener) => {
    try {
      listener(snapshot);
    } catch {
      // Ignore subscriber errors
    }
  });
};

const updateBackendStatus = (patch) => {
  backendStatus = { ...backendStatus, ...patch };
  notifyStatusListeners();
};

export const getBackendStatus = () => ({ ...backendStatus });

export const subscribeBackendStatus = (listener) => {
  if (typeof listener !== 'function') return () => {};
  statusListeners.add(listener);
  listener({ ...backendStatus });
  return () => {
    statusListeners.delete(listener);
  };
};

export const isBackendAwake = () => {
  return Boolean(lastBackendOkAt && Date.now() - lastBackendOkAt < WARM_CACHE_WINDOW_MS);
};

export const markBackendAwake = () => {
  const now = Date.now();
  lastBackendOkAt = now;
  if (backendStatus.status !== 'READY' || backendStatus.lastOkAt !== now) {
    updateBackendStatus({
      status: 'READY',
      startedAt: null,
      elapsedSeconds: 0,
      lastOkAt: now
    });
  }
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Polls /health/ping until the backend responds (handles Render free tier ~1 min cold starts).
 * Concurrent callers share the same in-flight wake-up promise.
 */
export const wakeUpBackend = ({ force = false, maxWaitMs = WAKEUP_MAX_WAIT_MS } = {}) => {
  if (!force && isBackendAwake()) {
    return Promise.resolve(true);
  }

  if (inFlightWakeUpPromise) {
    return inFlightWakeUpPromise;
  }

  const startedAt = Date.now();
  updateBackendStatus({
    status: 'WAKING',
    startedAt,
    elapsedSeconds: 0,
    attempt: 0
  });

  const elapsedTimer = setInterval(() => {
    updateBackendStatus({
      elapsedSeconds: Math.max(0, Math.floor((Date.now() - startedAt) / 1000))
    });
  }, 1000);

  inFlightWakeUpPromise = (async () => {
    let attempt = 0;

    try {
      while (Date.now() - startedAt < maxWaitMs) {
        attempt += 1;
        updateBackendStatus({
          attempt,
          elapsedSeconds: Math.max(0, Math.floor((Date.now() - startedAt) / 1000))
        });

        const remainingMs = maxWaitMs - (Date.now() - startedAt);
        if (remainingMs <= 0) break;

        try {
          const response = await axios.get(`${API_BASE_URL}/health/ping`, {
            timeout: Math.min(WAKEUP_ATTEMPT_TIMEOUT_MS, Math.max(3000, remainingMs)),
            headers: { Accept: 'application/json' }
          });

          if (response && response.status >= 200 && response.status < 300) {
            markBackendAwake();
            return true;
          }
        } catch {
          // Cold-start transient error (timeout, 502/503/504, or network error without CORS while booting)
        }

        const timeLeftAfterAttempt = maxWaitMs - (Date.now() - startedAt);
        if (timeLeftAfterAttempt <= 0) break;

        await sleep(Math.min(WAKEUP_POLL_INTERVAL_MS, timeLeftAfterAttempt));
      }

      updateBackendStatus({
        status: 'ERROR',
        elapsedSeconds: Math.max(0, Math.floor((Date.now() - startedAt) / 1000))
      });
      throw new Error('Server is taking longer than expected to start. Please try again in a moment.');
    } finally {
      clearInterval(elapsedTimer);
      inFlightWakeUpPromise = null;
    }
  })();

  return inFlightWakeUpPromise;
};

const isColdStartError = (error) => {
  if (!error) return false;
  if (error.code === 'ECONNABORTED') return true;
  if (!error.response) return true; // Network error / Render proxy 502-503 without CORS headers
  const status = error.response.status;
  return status === 408 || status === 502 || status === 503 || status === 504;
};

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: REQUEST_TIMEOUT_MS,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  }
});

// Request interceptor: wake backend if asleep and attach authentication token if available
api.interceptors.request.use(
  async (config) => {
    if (!config._skipWakeUpGate && !isBackendAwake()) {
      await wakeUpBackend();
    }

    const token = sessionStorage.getItem('goods_rental_token');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor: auto-retry on cold-start errors and normalize error messages
api.interceptors.response.use(
  (response) => {
    markBackendAwake();
    return response;
  },
  async (error) => {
    const config = error.config || {};
    const requestUrl = String(config.url || '');
    const method = String(config.method || 'get').toLowerCase();
    const isHealthEndpoint = requestUrl.includes('/health');
    const is503OnHealth = isHealthEndpoint && error.response?.status === 503;

    const canRetryColdStart =
      !config._coldStartRetried &&
      !config._skipColdStartRetry &&
      !is503OnHealth &&
      isColdStartError(error) &&
      (method === 'get' ||
        method === 'head' ||
        method === 'options' ||
        requestUrl.includes('/auth/login') ||
        !error.response ||
        [502, 503, 504].includes(error.response?.status));

    if (canRetryColdStart) {
      lastBackendOkAt = null;
      config._coldStartRetried = true;
      await wakeUpBackend({ force: true });
      return api.request(config);
    }

    let errorMessage = 'An unexpected network error occurred. Please verify backend server.';

    if (error.response) {
      const { status, data } = error.response;

      if (data && data.message) {
        errorMessage = data.message;
      } else {
        switch (status) {
          case 400:
            errorMessage = 'Invalid request parameters or validation failed.';
            break;
          case 401:
            errorMessage = 'Authentication required. Please log in.';
            // Clean up session if token expired
            sessionStorage.removeItem('goods_rental_token');
            sessionStorage.removeItem('goods_rental_user');
            break;
          case 403:
            errorMessage = 'Access denied. You do not have permission for this action.';
            break;
          case 404:
            errorMessage = 'Requested resource not found on server.';
            break;
          case 409:
            errorMessage = 'Conflict: Record already exists or database constraint violated.';
            break;
          case 500:
            errorMessage = 'Internal server error occurred in backend.';
            break;
          case 502:
          case 503:
          case 504:
            errorMessage = 'Server is starting up or temporarily unavailable. Please try again in a moment.';
            break;
          default:
            errorMessage = `Request failed with status code ${status}.`;
        }
      }
    } else if (error.code === 'ECONNABORTED') {
      errorMessage = 'Request timed out while waiting for the server. Please try again.';
    } else if (error.request) {
      errorMessage = `Unable to reach backend server at ${API_BASE_URL}. The server may still be restarting — please try again in a moment.`;
    } else if (error.message) {
      errorMessage = error.message;
    }

    const err = new Error(errorMessage);
    err.status = error.response?.status;
    err.data = error.response?.data;
    err.raw = error;
    return Promise.reject(err);
  }
);

export default api;
export { API_BASE_URL };
