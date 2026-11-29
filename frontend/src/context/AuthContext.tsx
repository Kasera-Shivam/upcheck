import type { User } from "@/@types";
import React from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getMeApi } from "@/api/account";
import { logoutApi } from "@/api/auth";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/error";

type AuthContextType = {
  loading: boolean;
  user: User | null;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
  updateUser: (patch: Partial<User>) => void;
  refreshUser: () => Promise<void>;
  logout: (all?: boolean) => Promise<void>;
};

const AuthContext = React.createContext<AuthContextType | null>(null);

export const AuthProvider = ({ children }: React.PropsWithChildren) => {
  const queryClient = useQueryClient();
  const [loading, setLoading] = React.useState(true);
  const [user, setUser] = React.useState<User | null>(null);

  const clearSession = React.useCallback(() => {
    setUser(null);
    queryClient.clear();
  }, [queryClient]);

  const refreshUser = React.useCallback(async () => {
    try {
      const me = await getMeApi();
      setUser(me);
    } catch {
      setUser(null);
    }
  }, []);

  React.useEffect(() => {
    refreshUser().finally(() => setLoading(false));
    window.addEventListener("auth:logout", clearSession);
    return () => window.removeEventListener("auth:logout", clearSession);
  }, [refreshUser, clearSession]);

  const updateUser = React.useCallback((patch: Partial<User>) => {
    setUser((prev) => (prev ? { ...prev, ...patch } : prev));
  }, []);

  const logout = React.useCallback(
    async (all = false) => {
      try {
        const res = await logoutApi(all);
        toast.success(res.message || "Logged out successfully.");
      } catch (err) {
        toast.error(getErrorMessage(err));
      } finally {
        clearSession();
      }
    },
    [clearSession],
  );

  const value = React.useMemo(
    () => ({ loading, user, setUser, updateUser, refreshUser, logout }),
    [loading, user, updateUser, refreshUser, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = React.useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>.");
  return ctx;
};
