import { Navigate, Outlet } from "react-router";
import { useAuth } from "@/context/AuthContext";
import Loader from "@/components/Loader";

const ProtectedRoute = () => {
  const { loading, user } = useAuth();
  if (loading) return <Loader />;
  if (!user) return <Navigate to="/account/login" replace />;
  return <Outlet />;
};

export default ProtectedRoute;
