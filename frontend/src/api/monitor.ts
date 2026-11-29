import type {
  Incident,
  Monitor,
  MonitorDetailsResponse,
  PaginationMeta,
  PingLog,
  PublicMonitorResponse,
} from "@/@types";
import type {
  MonitorFiltersSchema,
  MonitorFormSchema,
} from "@/validations/monitor.validation";
import { api } from "./index";

export const getMonitorListApi = async (filters: MonitorFiltersSchema) => {
  const res = await api.get("/monitor/list", { params: filters });
  return res.data.data as {
    monitors: Monitor[];
    pagination: PaginationMeta;
  };
};

export const createMonitorApi = async (data: MonitorFormSchema) => {
  const res = await api.post("/monitor/create", {
    ...data,
    alertEmail: data.alertEmail?.trim() || undefined,
    webhookUrl: data.webhookUrl?.trim() || null,
  });
  return res.data as { message: string; data: { monitor: Monitor } };
};

export const getMonitorDetailsApi = async (monitorId: string) => {
  const res = await api.get(`/monitor/${monitorId}/details`);
  return res.data.data as MonitorDetailsResponse;
};

export const getMonitorLogsApi = async (
  monitorId: string,
  params: { page?: number; limit?: number; status?: "all" | "up" | "down" },
) => {
  const res = await api.get(`/monitor/${monitorId}/logs`, { params });
  return res.data.data as { logs: PingLog[]; pagination: PaginationMeta };
};

export const getMonitorIncidentsApi = async (
  monitorId: string,
  params: { page?: number; limit?: number; status?: "open" | "resolved" },
) => {
  const res = await api.get(`/monitor/${monitorId}/incidents`, { params });
  return res.data.data as {
    incidents: Incident[];
    pagination: PaginationMeta;
  };
};

export const getPublicMonitorStatusApi = async (monitorId: string) => {
  const res = await api.get(`/monitor/public/${monitorId}`);
  return res.data.data as PublicMonitorResponse;
};

export const updateMonitorApi = async (
  monitorId: string,
  data: Partial<MonitorFormSchema>,
) => {
  const res = await api.patch(`/monitor/${monitorId}/update`, {
    ...data,
    ...(data.alertEmail !== undefined && {
      alertEmail: data.alertEmail.trim() || undefined,
    }),
    ...(data.webhookUrl !== undefined && {
      webhookUrl: data.webhookUrl.trim() || null,
    }),
  });
  return res.data as { message: string; data: { monitor: Monitor } };
};

export const toggleMonitorApi = async (monitorId: string) => {
  const res = await api.patch(`/monitor/${monitorId}/toggle`);
  return res.data as { message: string; data: { monitor: Monitor } };
};

export const deleteMonitorApi = async (monitorId: string, name: string) => {
  const res = await api.delete(`/monitor/${monitorId}/delete`, {
    data: { name },
  });
  return res.data as { message: string };
};
