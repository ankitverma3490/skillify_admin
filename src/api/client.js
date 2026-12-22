import axios from "axios";

export const API_BASE =
  import.meta.env.VITE_API_BASE_URL ||
  "https://skillifysalon.ashokagroup.org/respark-api/api/v1";

export const FRANCHISE_PANEL_URL =
  import.meta.env.VITE_FRANCHISE_PANEL_URL || "http://localhost:5173/login";

export const LIVE_WEB_URL =
  import.meta.env.VITE_LIVE_WEB_URL || "http://localhost:3000";

const STORAGE_KEY = "skillify_superadmin_session";

export const api = axios.create({ baseURL: API_BASE });

export function getSavedSession() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveSession(session) {
  if (!session) {
    localStorage.removeItem(STORAGE_KEY);
    delete api.defaults.headers.common.Authorization;
    return;
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  if (session.accessToken) {
    api.defaults.headers.common.Authorization = `Bearer ${session.accessToken}`;
  }
}

export function formatApiError(err, fallback = "Something went wrong") {
  return (
    err?.response?.data?.message ||
    err?.response?.data?.error ||
    err?.message ||
    fallback
  );
}

api.interceptors.request.use((config) => {
  const session = getSavedSession();
  if (session?.accessToken && !config.headers?.Authorization) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${session.accessToken}`;
  }
  return config;
});
