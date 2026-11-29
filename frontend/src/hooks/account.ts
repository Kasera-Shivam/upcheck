import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  changePasswordApi,
  getSecurityOverviewApi,
  removeAvatarApi,
  revokeSessionsApi,
  updateAccountApi,
  updateAvatarApi,
} from "@/api/account";
import { useAuth } from "@/context/AuthContext";
import { getErrorMessage } from "@/lib/error";

export const useUpdateAccount = () => {
  const { updateUser } = useAuth();
  return useMutation({
    mutationFn: updateAccountApi,
    onSuccess: (res) => {
      updateUser(res.data.user);
      toast.success(res.message);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
};

export const useUpdateAvatar = () => {
  const { updateUser } = useAuth();
  return useMutation({
    mutationFn: updateAvatarApi,
    onSuccess: (res) => {
      updateUser(res.data.user);
      toast.success(res.message);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
};

export const useRemoveAvatar = () => {
  const { updateUser } = useAuth();
  return useMutation({
    mutationFn: removeAvatarApi,
    onSuccess: (res) => {
      updateUser(res.data.user);
      toast.success(res.message);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
};

export const useChangePassword = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: changePasswordApi,
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ["security-overview"] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
};

export const useSecurityOverview = () =>
  useQuery({
    queryKey: ["security-overview"],
    queryFn: getSecurityOverviewApi,
  });

export const useRevokeSessions = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: revokeSessionsApi,
    onSuccess: (res) => {
      toast.success(res.message);
      queryClient.invalidateQueries({ queryKey: ["security-overview"] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
};
