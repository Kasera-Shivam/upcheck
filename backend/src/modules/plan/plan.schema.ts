import { z } from "zod";
import { nanoIdSchema } from "../../schemas/common.schema";

const CreateOrderSchema = z.object({ planId: nanoIdSchema });

const VerifyPaymentSchema = z.object({
  planId: nanoIdSchema,
  razorpay_order_id: z.string().trim().min(1, "Order ID is required."),
  razorpay_payment_id: z.string().trim().min(1, "Payment ID is required."),
  razorpay_signature: z.string().trim().min(1, "Signature is required."),
});

const RecordFailedPaymentSchema = z.object({
  planId: nanoIdSchema,
  razorpay_order_id: z.string().trim().min(1, "Order ID is required."),
  razorpay_payment_id: z.string().trim().optional(),
  reason: z.string().trim().max(500).optional(),
});

const RecordCancelledPaymentSchema = z.object({
  planId: nanoIdSchema,
  razorpay_order_id: z.string().trim().min(1, "Order ID is required."),
  reason: z.string().trim().max(500).optional(),
});

const PaymentHistoryQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  status: z
    .enum(["all", "pending", "success", "failed", "cancelled"])
    .default("all"),
});

export default {
  CreateOrderSchema,
  VerifyPaymentSchema,
  RecordFailedPaymentSchema,
  RecordCancelledPaymentSchema,
  PaymentHistoryQuerySchema,
};
export type CreateOrderSchema = z.infer<typeof CreateOrderSchema>;
export type VerifyPaymentSchema = z.infer<typeof VerifyPaymentSchema>;
export type RecordFailedPaymentSchema = z.infer<typeof RecordFailedPaymentSchema>;
export type RecordCancelledPaymentSchema = z.infer<typeof RecordCancelledPaymentSchema>;
export type PaymentHistoryQuerySchema = z.infer<typeof PaymentHistoryQuerySchema>;
