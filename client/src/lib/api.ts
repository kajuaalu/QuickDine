import axios from "axios";

const API_BASE_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") || "http://localhost:5000/api";

export const api = axios.create({
  baseURL: API_BASE_URL,
});

// Let axios set JSON content-type for plain objects; for FormData browser sets boundary.
api.interceptors.request.use((config) => {
  const isFormData = typeof FormData !== "undefined" && config.data instanceof FormData;
  if (!isFormData) {
    config.headers = config.headers || {};
    if (!config.headers["Content-Type"]) config.headers["Content-Type"] = "application/json";
  } else if (config.headers) {
    delete (config.headers as any)["Content-Type"];
    delete (config.headers as any)["content-type"];
  }
  return config;
});

export function getAuthToken() {
  return localStorage.getItem("token");
}

export function setAuthToken(token: string | null) {
  if (token) {
    localStorage.setItem("token", token);
    api.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    localStorage.removeItem("token");
    delete api.defaults.headers.common.Authorization;
  }
}

// Initialize auth header from stored token
const existing = getAuthToken();
if (existing) {
  api.defaults.headers.common.Authorization = `Bearer ${existing}`;
}

export function getApiErrorMessage(error: unknown, fallback = "Something went wrong") {
  if (axios.isAxiosError(error)) {
    const msg = (error.response?.data as any)?.message;
    if (typeof msg === "string" && msg.trim()) return msg;
    if (error.message) return error.message;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}
