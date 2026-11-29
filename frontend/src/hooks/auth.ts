import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import {
  createAccountApi,
  forgotPasswordApi,
  loginApi,
  resendOtpApi,
  resetPasswordApi,
  verifyAccountApi,
} from "@/api/auth";
import { useAuth } from "@/context/AuthContext";
import { getErrorMessage } from "@/lib/error";

export const useCreateAccount = () =>
  useMutation({
    mutationFn: createAccountApi,
    onSuccess: (res) => toast.success(res.message),
    onError: (err) => toast.error(getErrorMessage(err)),
  });

export const useVerifyAccount = () => {
  const { setUser } = useAuth();
  const navigate = useNavigate();
  return useMutation({
    mutationFn: verifyAccountApi,
    onSuccess: (res) => {
      setUser(res.data.user);
      toast.success(res.message);
      navigate("/", { replace: true });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
};

export const useResendOtp = () =>
  useMutation({
    mutationFn: resendOtpApi,
    onSuccess: (res) => toast.success(res.message),
    onError: (err) => toast.error(getErrorMessage(err)),
  });

export const useLogin = () => {
  const { setUser } = useAuth();
  const navigate = useNavigate();
  return useMutation({
    mutationFn: loginApi,
    onSuccess: (res) => {
      setUser(res.data.user);
      toast.success(res.message);
      navigate("/", { replace: true });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
};

export const useForgotPassword = () =>
  useMutation({
    mutationFn: forgotPasswordApi,
    onSuccess: (res) => toast.success(res.message),
    onError: (err) => toast.error(getErrorMessage(err)),
  });

export const useResetPassword = () => {
  const navigate = useNavigate();
  return useMutation({
    mutationFn: resetPasswordApi,
    onSuccess: (res) => {
      toast.success(res.message);
      navigate("/account/login", { replace: true });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
};
