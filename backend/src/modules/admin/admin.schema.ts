import z from "zod";
import authSchema from "../auth/auth.schema";
import { currencyEnum, monitorStatusEnum } from "../../db/schema";

const AdminLoginSchema = authSchema.EmailSchema.extend({
  password: z.string("Password is required.").min(1, "Password is required."),
});

const AdminUsersQuerySchema = z.object({
  search: z.string().trim().max(128).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(15),
});

const AdminMonitorsQuerySchema = z.object({
  search: z.string().trim().max(128).optional(),
  status: z.enum(monitorStatusEnum.enumValues).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

const AdminPaymentsQuerySchema = z.object({
  status: z
    .enum(["all", "pending", "success", "failed", "cancelled"])
    .default("all"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(15),
});

const CreatePlanSchema = z.object({
  name: z
    .string("Plan name is required.")
    .trim()
    .min(2, "Name must be at least 2 characters.")
    .max(64, "Name cannot exceed 64 characters."),
  slug: z
    .string("Plan slug is required.")
    .trim()
    .toLowerCase()
    .min(2, "Slug must be at least 2 characters.")
    .max(32, "Slug cannot exceed 32 characters.")
    .regex(
      /^[a-z0-9-]+$/,
      "Slug allows lowercase letters, numbers, and hyphens.",
    ),
  description: z.string().trim().max(240).optional(),
  priceMonthly: z.coerce.number().int().min(0, "Price cannot be negative."),
  currency: z.enum(currencyEnum.enumValues).default("INR"),
  maxMonitors: z.coerce.number().int().min(1).max(500).default(5),
  minIntervalMinutes: z.coerce.number().int().min(1).max(60).default(5),
  logRetentionDays: z.coerce.number().int().min(1).max(365).default(7),
  webhookAlertsEnabled: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

const TogglePlanSchema = z.object({
  isActive: z.boolean().optional(),
  priceMonthly: z.coerce.number().int().min(0).optional(),
  maxMonitors: z.coerce.number().int().min(1).max(500).optional(),
  minIntervalMinutes: z.coerce.number().int().min(1).max(60).optional(),
  logRetentionDays: z.coerce.number().int().min(1).max(365).optional(),
  webhookAlertsEnabled: z.boolean().optional(),
});

export default {
  AdminLoginSchema,
  AdminUsersQuerySchema,
  AdminMonitorsQuerySchema,
  AdminPaymentsQuerySchema,
  CreatePlanSchema,
  TogglePlanSchema,
};

export type AdminLoginSchema = z.infer<typeof AdminLoginSchema>;
export type AdminUsersQuerySchema = z.infer<typeof AdminUsersQuerySchema>;
export type AdminMonitorsQuerySchema = z.infer<typeof AdminMonitorsQuerySchema>;
export type AdminPaymentsQuerySchema = z.infer<typeof AdminPaymentsQuerySchema>;
export type CreatePlanSchema = z.infer<typeof CreatePlanSchema>;
export type TogglePlanSchema = z.infer<typeof TogglePlanSchema>;
