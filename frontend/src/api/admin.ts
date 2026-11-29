import type {
  AdminManagedUser,
  AdminMonitorSummary,
  AdminOverviewResponse,
  AdminPaymentItem,
  AdminPlanItem,
  AdminUserProfile,
  Currency,
  MonitorStatus,
  PaginationMeta,
  PaymentStatus,
} from "@/@types";
import { api } from "./index";

export const adminLoginApi = async (data: {
  email: string;
  password: string;
}) => {
  const res = await api.post("/admin/login", data);
  return res.data as { message: string; data: { admin: AdminUserProfile } };
};

export const adminLogoutApi = async () => {
  const res = await api.post("/admin/logout");
  return res.data as { message: string };
};

export const getAdminMeApi = async () => {
  const res = await api.get("/admin/me");
  return res.data.data.admin as AdminUserProfile;
};

export const getAdminOverviewApi = async () => {
  const res = await api.get("/admin/overview");
  return res.data.data as AdminOverviewResponse;
};

export const getAdminUsersApi = async (params: {
  page: number;
  limit: number;
  search?: string;
}) => {
  const res = await api.get("/admin/users", { params });
  return res.data.data as {
    users: AdminManagedUser[];
    pagination: PaginationMeta;
  };
};

export const getAdminMonitorsApi = async (params: {
  page: number;
  limit: number;
  search?: string;
  status?: MonitorStatus;
}) => {
  const res = await api.get("/admin/monitors", { params });
  return res.data.data as {
    monitors: AdminMonitorSummary[];
    pagination: PaginationMeta;
  };
};

export const getAdminPlansApi = async () => {
  const res = await api.get("/admin/plans");
  return res.data.data.plans as AdminPlanItem[];
};

export const createAdminPlanApi = async (data: {
  name: string;
  slug: string;
  description?: string;
  priceMonthly: number;
  currency: Currency;
  maxMonitors: number;
  minIntervalMinutes: number;
  logRetentionDays: number;
  webhookAlertsEnabled: boolean;
  isActive: boolean;
}) => {
  const res = await api.post("/admin/plans", data);
  return res.data as { message: string; data: { plan: AdminPlanItem } };
};

export const updateAdminPlanApi = async (
  planId: string,
  data: {
    isActive?: boolean;
    priceMonthly?: number;
    maxMonitors?: number;
    minIntervalMinutes?: number;
    logRetentionDays?: number;
    webhookAlertsEnabled?: boolean;
  },
) => {
  const res = await api.patch(`/admin/plans/${planId}`, data);
  return res.data as { message: string; data: { plan: AdminPlanItem } };
};

export const getAdminPaymentsApi = async (params: {
  page: number;
  limit: number;
  status: "all" | PaymentStatus;
}) => {
  const res = await api.get("/admin/payments", { params });
  return res.data.data as {
    payments: AdminPaymentItem[];
    pagination: PaginationMeta;
  };
};
