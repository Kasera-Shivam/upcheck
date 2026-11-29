import z from "zod";

const numericField = (
  min: number,
  max: number,
  minMsg: string,
  maxMsg: string,
) =>
  z.coerce
    .number({ error: "Must be a number." })
    .refine((val) => Number.isFinite(val), "Must be a number.")
    .pipe(
      z
        .number({ error: "Must be a number." })
        .int("Must be a whole number.")
        .min(min, minMsg)
        .max(max, maxMsg),
    );

export const MonitorFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Monitor name is required.")
    .max(128, "Name cannot exceed 128 characters."),
  url: z
    .string()
    .trim()
    .min(1, "Target URL is required.")
    .url("Enter a valid URL (including http:// or https://)."),
  method: z.enum(["GET", "POST", "HEAD"]),
  intervalMinutes: numericField(
    1,
    60,
    "Minimum 1 minute.",
    "Maximum 60 minutes.",
  ),
  timeoutSeconds: numericField(
    3,
    30,
    "Minimum 3 seconds.",
    "Maximum 30 seconds.",
  ),
  failureThreshold: numericField(
    1,
    10,
    "Minimum 1 failure.",
    "Maximum 10 failures.",
  ),
  alertEmail: z
    .string()
    .trim()
    .toLowerCase()
    .email("Invalid alert email address.")
    .optional()
    .or(z.literal("")),
  webhookUrl: z
    .string()
    .trim()
    .url("Invalid webhook URL.")
    .optional()
    .or(z.literal("")),
});

export const MonitorFiltersSchema = z.object({
  search: z.string().optional(),
  status: z.enum(["pending", "up", "down", "paused"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export type MonitorFormInput = z.input<typeof MonitorFormSchema>;
export type MonitorFormOutput = z.output<typeof MonitorFormSchema>;
export type MonitorFormValues = MonitorFormOutput;
export type MonitorFiltersSchema = z.infer<typeof MonitorFiltersSchema>;
