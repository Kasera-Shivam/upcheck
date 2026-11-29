import { Outlet } from "react-router";

const AuthLayout = () => {
  return (
    <main className="flex min-h-screen w-screen max-w-full justify-center px-4">
      <Outlet />
    </main>
  );
};

export default AuthLayout;
