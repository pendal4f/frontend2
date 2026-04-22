import axios from "axios";
import { clearTokens, getAccessToken, getRefreshToken, setTokens } from "../lib/tokens";

export const apiClient = axios.create({
  baseURL: "http://localhost:3005/api",
  timeout: 10000,
});

apiClient.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshPromise = null;

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error?.config;
    const status = error?.response?.status;

    if (!originalRequest || originalRequest._retry) throw error;
    if (status !== 401) throw error;

    const refreshToken = getRefreshToken();
    if (!refreshToken) {
      clearTokens();
      throw error;
    }

    originalRequest._retry = true;

    try {
      refreshPromise =
        refreshPromise ??
        axios.post(
          "http://localhost:3005/api/auth/refresh",
          {},
          { headers: { "X-Refresh-Token": refreshToken }, timeout: 10000 }
        );

      const resp = await refreshPromise;
      refreshPromise = null;

      const { accessToken: newAccessToken, refreshToken: newRefreshToken } = resp.data || {};
      if (!newAccessToken || !newRefreshToken) throw error;
      setTokens({ accessToken: newAccessToken, refreshToken: newRefreshToken });

      originalRequest.headers = originalRequest.headers ?? {};
      originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
      return apiClient(originalRequest);
    } catch (refreshError) {
      refreshPromise = null;
      clearTokens();
      throw refreshError;
    }
  }
);
