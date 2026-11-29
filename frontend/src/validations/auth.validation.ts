import z from "zod";

export const EmailSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Email is required.")
    .max(256, "Email cannot exceed 256 characters.")
    .email("Invalid email address."),
});

export const CreateAccountSchema = EmailSchema.extend({
  firstName: z
    .string()
    .trim()
    .min(1, "First name is required.")
    .max(64, "First name cannot exceed 64 characters."),
  lastName: z
    .string()
    .trim()
    .max(64, "Last name cannot exceed 64 characters.")
    .optional(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters long."),
});

export const VerifyAccountSchema = EmailSchema.extend({
  otp: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "OTP must be exactly 6 digits."),
});

export const LoginSchema = EmailSchema.extend({
  password: z.string().min(1, "Password is required."),
});

export const ResetPasswordSchema = z
  .object({
    token: z.string().trim().min(1, "Reset token is required."),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters long."),
    confirmPassword: z.string().min(1, "Please confirm your password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export type EmailSchema = z.infer<typeof EmailSchema>;
export type CreateAccountSchema = z.infer<typeof CreateAccountSchema>;
export type VerifyAccountSchema = z.infer<typeof VerifyAccountSchema>;
export type LoginSchema = z.infer<typeof LoginSchema>;
export type ResetPasswordSchema = z.infer<typeof ResetPasswordSchema>;
