import React from "react";
import type { AdminUserProfile } from "@/@types";
import { adminLogoutApi, getAdminMeApi } from "@/api/admin";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/error";

type AdminContextType = {
  loading: boolean;
  admin: AdminUserProfile | null;
  setAdmin: React.Dispatch<React.SetStateAction<AdminUserProfile | null>>;
  refreshAdmin: () => Promise<void>;
  logoutAdmin: () => Promise<void>;
};

const AdminContext = React.createContext<AdminContextType | null>(null);

export const AdminProvider = ({ children }: React.PropsWithChildren) => {
  const [loading, setLoading] = React.useState(true);
  const [admin, setAdmin] = React.useState<AdminUserProfile | null>(null);

  const refreshAdmin = React.useCallback(async () => {
    try {
      const me = await getAdminMeApi();
      setAdmin(me);
    } catch {
      setAdmin(null);
    }
  }, []);

  React.useEffect(() => {
    refreshAdmin().finally(() => setLoading(false));
  }, [refreshAdmin]);

  const logoutAdmin = React.useCallback(async () => {
    try {
      const res = await adminLogoutApi();
      toast.success(res.message || "Logged out.");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setAdmin(null);
    }
  }, []);

  const value = React.useMemo(
    () => ({ loading, admin, setAdmin, refreshAdmin, logoutAdmin }),
    [loading, admin, refreshAdmin, logoutAdmin],
  );

  return (
    <AdminContext.Provider value={value}>{children}</AdminContext.Provider>
  );
};

export const useAdmin = () => {
  const ctx = React.useContext(AdminContext);
  if (!ctx) throw new Error("useAdmin must be used inside <AdminProvider>.");
  return ctx;
};
