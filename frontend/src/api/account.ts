import type { SecurityOverview, User } from "@/@types";
import { api } from "./index";

export const getMeApi = async () => {
  const res = await api.get("/account/me");
  return res.data.data.user as User;
};

export const updateAccountApi = async (data: {
  firstName: string;
  lastName?: string;
}) => {
  const res = await api.patch("/account/update", {
    firstName: data.firstName,
    lastName: data.lastName?.trim() || null,
  });
  return res.data as { message: string; data: { user: User } };
};

export const updateAvatarApi = async (file: File) => {
  const formData = new FormData();
  formData.append("avatar", file);
  const res = await api.patch("/account/avatar/update", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data as { message: string; data: { user: User } };
};

export const removeAvatarApi = async () => {
  const res = await api.delete("/account/avatar/delete");
  return res.data as { message: string; data: { user: User } };
};

export const changePasswordApi = async (data: {
  currentPassword?: string;
  newPassword: string;
}) => {
  const res = await api.patch("/account/change-password", {
    ...(data.currentPassword ? { currentPassword: data.currentPassword } : {}),
    newPassword: data.newPassword,
  });
  return res.data as { message: string };
};

export const getSecurityOverviewApi = async () => {
  const res = await api.get("/account/security");
  return res.data.data as SecurityOverview;
};

export const revokeSessionsApi = async (params: {
  sessionId?: string;
  allOther?: boolean;
}) => {
  const res = await api.delete("/account/sessions", {
    params: params.allOther
      ? { allOther: "true" }
      : { sessionId: params.sessionId },
  });
  return res.data as { message: string };
};
