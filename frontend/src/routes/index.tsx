import { createBrowserRouter } from "react-router";
import PublicRoute from "./PublicRoute";
import ProtectedRoute from "./ProtectedRoute";
import AuthLayout from "@/layouts/AuthLayout";
import AppLayout from "@/layouts/AppLayout";
import CreateAccount from "@/pages/account/CreateAccount";
import Login from "@/pages/account/Login";
import ForgotPassword from "@/pages/account/ForgotPassword";
import ResetPassword from "@/pages/account/ResetPassword";
import Home from "@/pages/home/Home";
import MonitorsDashboard from "@/pages/monitor/MonitorsDashboard";
import MonitorDetails from "@/pages/monitor/MonitorDetails";
import Plans from "@/pages/plans/Plans";
import Settings from "@/pages/settings/Settings";
import PublicStatus from "@/pages/public/PublicStatus";
import AdminLogin from "@/pages/admin/AdminLogin";
import AdminDashboard from "@/pages/admin/AdminDashboard";
import NotFound from "@/pages/not-found/NotFound";

const router = createBrowserRouter([
  {
    path: "status/:monitorId",
    element: <PublicStatus />,
  },
  {
    path: "admin/login",
    element: <AdminLogin />,
  },
  {
    path: "admin",
    element: <AdminDashboard />,
  },
  {
    element: <PublicRoute />,
    children: [
      {
        path: "account",
        element: <AuthLayout />,
        children: [
          { path: "create", element: <CreateAccount /> },
          { path: "login", element: <Login /> },
          { path: "password/forgot", element: <ForgotPassword /> },
        ],
      },
    ],
  },
  {
    path: "account/reset-password",
    element: <AuthLayout />,
    children: [{ index: true, element: <ResetPassword /> }],
  },
  {
    path: "/",
    element: <AppLayout />,
    children: [
      { index: true, element: <Home /> },
      {
        path: "monitors",
        element: <ProtectedRoute />,
        children: [{ index: true, element: <MonitorsDashboard /> }],
      },
      {
        element: <ProtectedRoute />,
        children: [
          { path: "monitors/:monitorId", element: <MonitorDetails /> },
          { path: "plans", element: <Plans /> },
          { path: "settings", element: <Settings /> },
        ],
      },
    ],
  },
  { path: "*", element: <NotFound /> },
]);

export default router;
