import React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  createMonitorApi,
  deleteMonitorApi,
  getMonitorDetailsApi,
  getMonitorIncidentsApi,
  getMonitorListApi,
  getMonitorLogsApi,
  getPublicMonitorStatusApi,
  toggleMonitorApi,
  updateMonitorApi,
} from "@/api/monitor";
import type {
  MonitorFiltersSchema,
  MonitorFormSchema,
} from "@/validations/monitor.validation";
import { useAuth } from "@/context/AuthContext";
import { getErrorMessage } from "@/lib/error";

export const useMonitors = (filters: MonitorFiltersSchema) => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["monitors", filters],
    queryFn: () => getMonitorListApi(filters),
    enabled: Boolean(user),
    refetchInterval: 30_000,
  });
};

export const useMonitorDetails = (monitorId: string) => {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["monitor", monitorId],
    queryFn: () => getMonitorDetailsApi(monitorId),
    enabled: Boolean(monitorId),
    refetchInterval: 30_000,
  });

  React.useEffect(() => {
    if (!query.dataUpdatedAt || !monitorId) return;
    void queryClient.invalidateQueries({
      queryKey: ["monitor-logs", monitorId],
    });
    void queryClient.invalidateQueries({
      queryKey: ["monitor-incidents", monitorId],
    });
  }, [query.dataUpdatedAt, monitorId, queryClient]);

  return query;
};

export const useMonitorLogs = (
  monitorId: string,
  params: { page: number; limit: number; status: "all" | "up" | "down" },
) =>
  useQuery({
    queryKey: ["monitor-logs", monitorId, params],
    queryFn: () => getMonitorLogsApi(monitorId, params),
    enabled: Boolean(monitorId),
    refetchInterval: 30_000,
  });

export const useMonitorIncidents = (
  monitorId: string,
  params: { page: number; limit: number; status?: "open" | "resolved" },
) =>
  useQuery({
    queryKey: ["monitor-incidents", monitorId, params],
    queryFn: () => getMonitorIncidentsApi(monitorId, params),
    enabled: Boolean(monitorId),
  });

export const usePublicMonitorStatus = (monitorId: string) =>
  useQuery({
    queryKey: ["public-monitor", monitorId],
    queryFn: () => getPublicMonitorStatusApi(monitorId),
    enabled: Boolean(monitorId),
    refetchInterval: 30_000,
  });

export const useCreateMonitor = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createMonitorApi,
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ["monitors"] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
};

export const useUpdateMonitor = (monitorId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<MonitorFormSchema>) =>
      updateMonitorApi(monitorId, data),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ["monitors"] });
      queryClient.invalidateQueries({ queryKey: ["monitor", monitorId] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
};

export const useToggleMonitor = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: toggleMonitorApi,
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ["monitors"] });
      queryClient.invalidateQueries({
        queryKey: ["monitor", res.data.monitor.id],
      });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
};

export const useDeleteMonitor = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ monitorId, name }: { monitorId: string; name: string }) =>
      deleteMonitorApi(monitorId, name),
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ["monitors"] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
};
