import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

export const api = axios.create({
  baseURL: `${API_URL}/api`,
  withCredentials: true,
});

api.interceptors.response.use(
  (res) => res,
  (error) => {
    const url = error.config?.url ?? "";
    const isAuthRoute = /\/(account\/(login|create|verify|resend-otp|forgot-password|reset-password|me)|admin\/)/.test(
      url,
    );
    if (error.response?.status === 401 && !isAuthRoute) {
      window.dispatchEvent(new Event("auth:logout"));
    }
    return Promise.reject(error);
  },
);
