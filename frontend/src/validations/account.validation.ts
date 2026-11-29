import z from "zod";

export const UpdateAccountSchema = z.object({
  firstName: z
    .string("First name is required.")
    .trim()
    .min(1, "First name is required.")
    .max(64, "First name cannot exceed 64 characters."),
  lastName: z
    .string("Last name is required.")
    .trim()
    .max(64, "Last name cannot exceed 64 characters.")
    .optional(),
});

export const ChangePasswordSchema = z
  .object({
    currentPassword: z.string().optional(),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters long.")
      .max(128, "New password cannot exceed 128 characters."),
    confirmPassword: z.string().min(1, "Please confirm your new password."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export type UpdateAccountSchema = z.infer<typeof UpdateAccountSchema>;
export type ChangePasswordSchema = z.infer<typeof ChangePasswordSchema>;
