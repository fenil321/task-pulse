import axios from "axios";

const http = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api",
  withCredentials: true,
});

let getAccessToken = () => null;
let onTokenRefreshed = () => {};
let onAuthFailed = () => {};

export function bindAuthHandlers({ getToken, setToken, logout }) {
  getAccessToken = getToken;
  onTokenRefreshed = setToken;
  onAuthFailed = logout;
}

http.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let isRefreshing = false;
let queue = [];

// 1) Fix queue flushing: items are { resolve, reject } objects
function flushQueue(error, token = null) {
  queue.forEach(({ resolve, reject }) => {
    if (error) {
      reject(error);
    } else {
      resolve(token);
    }
  });
  queue = [];
}

http.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;
    const isRefreshRequest = original?.url?.includes("/auth/refresh");

    // 2) & 3) Only refresh on 401 for non-refresh requests that haven't retried
    if (
      !original ||
      status !== 401 ||
      original._retry ||
      original._skipAuthRefresh ||
      isRefreshRequest
    ) {
      return Promise.reject(error);
    }

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        queue.push({
          resolve: (token) => {
            original.headers = original.headers ?? {};
            original.headers.Authorization = `Bearer ${token}`;
            resolve(http(original));
          },
          reject,
        });
      });
    }

    original._retry = true;
    isRefreshing = true;

    try {
      // Skip interceptor refresh on this call as well
      const { data } = await http.post("/auth/refresh", null, {
        _skipAuthRefresh: true,
      });

      // 4) Support both accessToken and access_token
      const newToken = data.accessToken ?? data.access_token;
      if (!newToken) {
        throw new Error("Missing access token in refresh response");
      }

      onTokenRefreshed(newToken);
      flushQueue(null, newToken);

      original.headers = original.headers ?? {};
      original.headers.Authorization = `Bearer ${newToken}`;
      return http(original);
    } catch (refreshError) {
      flushQueue(refreshError, null);
      onAuthFailed();
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  },
);

export default http;
