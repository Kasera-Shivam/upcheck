import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { PaymentStatus } from "@/@types";
import {
  createUpgradeOrderApi,
  getAvailablePlansApi,
  getPaymentHistoryApi,
  recordCancelledPaymentApi,
  recordFailedPaymentApi,
  verifyPaymentApi,
} from "@/api/plan";
import { useAuth } from "@/context/AuthContext";
import { getErrorMessage } from "@/lib/error";

export const usePlans = () =>
  useQuery({
    queryKey: ["plans"],
    queryFn: getAvailablePlansApi,
  });

export const usePaymentHistory = (params: {
  page: number;
  limit: number;
  status: "all" | PaymentStatus;
}) =>
  useQuery({
    queryKey: ["payment-history", params],
    queryFn: () => getPaymentHistoryApi(params),
  });

export const useCreateUpgradeOrder = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createUpgradeOrderApi,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["payment-history"] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
};

export const useRecordFailedPayment = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: recordFailedPaymentApi,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["payment-history"] });
    },
  });
};

export const useRecordCancelledPayment = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: recordCancelledPaymentApi,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["payment-history"] });
    },
  });
};

export const useVerifyPayment = () => {
  const { refreshUser } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: verifyPaymentApi,
    onSuccess: async (res) => {
      await refreshUser();
      void queryClient.invalidateQueries({ queryKey: ["payment-history"] });
      toast.success(res.message);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
};
