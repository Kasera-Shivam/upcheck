import type { User } from "@/@types";
import type {
  CreateAccountSchema,
  EmailSchema,
  LoginSchema,
  VerifyAccountSchema,
} from "@/validations/auth.validation";
import { api } from "./index";

export const createAccountApi = async (data: CreateAccountSchema) => {
  const res = await api.post("/account/create", {
    ...data,
    lastName: data.lastName?.trim() || null,
  });
  return res.data as { message: string };
};

export const verifyAccountApi = async (data: VerifyAccountSchema) => {
  const res = await api.post("/account/verify", data);
  return res.data as { message: string; data: { user: User } };
};

export const resendOtpApi = async (data: EmailSchema) => {
  const res = await api.post("/account/resend-otp", data);
  return res.data as { message: string };
};

export const loginApi = async (data: LoginSchema) => {
  const res = await api.post("/account/login", data);
  return res.data as { message: string; data: { user: User } };
};

export const forgotPasswordApi = async (data: EmailSchema) => {
  const res = await api.post("/account/forgot-password", data);
  return res.data as { message: string };
};

export const resetPasswordApi = async (data: {
  token: string;
  password: string;
}) => {
  const res = await api.post("/account/reset-password", data);
  return res.data as { message: string };
};

export const logoutApi = async (all = false) => {
  const res = await api.post("/account/logout", null, {
    params: { all: all ? "true" : "false" },
  });
  return res.data as { message: string };
};
