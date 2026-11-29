import type { PaginationMeta, PaymentRecord, PaymentStatus, Plan } from "@/@types";
import { api } from "./index";

export const getAvailablePlansApi = async () => {
  const res = await api.get("/plan/list");
  return res.data.data.plans as Plan[];
};

export const createUpgradeOrderApi = async (planId: string) => {
  const res = await api.post("/plan/create-order", { planId });
  return res.data.data as {
    orderId: string;
    amount: number;
    currency: string;
    keyId: string;
    pricing: {
      basePrice: number;
      creditAmount: number;
      payableAmount: number;
    };
    plan: {
      id: string;
      name: string;
      priceMonthly: number;
      currency: string;
    };
  };
};

export const recordFailedPaymentApi = async (payload: {
  planId: string;
  razorpay_order_id: string;
  razorpay_payment_id?: string;
  reason?: string;
}) => {
  const res = await api.post("/plan/record-failure", payload);
  return res.data as { message: string };
};

export const recordCancelledPaymentApi = async (payload: {
  planId: string;
  razorpay_order_id: string;
  reason?: string;
}) => {
  const res = await api.post("/plan/record-cancellation", payload);
  return res.data as { message: string };
};

export const verifyPaymentApi = async (payload: {
  planId: string;
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}) => {
  const res = await api.post("/plan/verify-payment", payload);
  return res.data as { message: string };
};

export const getPaymentHistoryApi = async (params: {
  page: number;
  limit: number;
  status: "all" | PaymentStatus;
}) => {
  const res = await api.get("/plan/history", { params });
  return res.data.data as {
    payments: PaymentRecord[];
    pagination: PaginationMeta;
  };
};
