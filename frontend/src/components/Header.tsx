import React from "react";
import { Link, NavLink } from "react-router";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";
import { NAV } from "@/lib/link";
import Logo from "./Logo";
import { Button, buttonVariants } from "./ui/button";
import { PlusIcon } from "lucide-react";
import ProfileDropdown from "./ProfileDropdown";
import MonitorFormDialog from "./MonitorFormDialog";

const Header = () => {
  const { user, loading } = useAuth();
  const [createOpen, setCreateOpen] = React.useState(false);

  return (
    <header className="border-b-muted h-16 w-screen max-w-full border-b">
      <div className="flex h-full w-full items-center justify-between px-5">
        <Link to="/" title="UpCheck">
          <Logo showPlan />
        </Link>

        <div className="flex items-center space-x-3 sm:space-x-6">
          {!loading && user ? (
            <React.Fragment>
              <nav className="hidden items-center gap-1 lg:flex">
                {NAV.map(({ to, label, icon: Icon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    className={({ isActive }) =>
                      cn(
                        buttonVariants({
                          variant: isActive ? "secondary" : "ghost",
                          size: "default",
                        }),
                        !isActive && "text-muted-foreground",
                      )
                    }
                  >
                    <Icon className="size-4" />
                    {label}
                  </NavLink>
                ))}
              </nav>

              <Button
                aria-label="New Monitor"
                onClick={() => setCreateOpen(true)}
              >
                <PlusIcon />
                <span className="hidden sm:inline">New Monitor</span>
              </Button>

              <ProfileDropdown />

              <MonitorFormDialog
                open={createOpen}
                onOpenChange={setCreateOpen}
              />
            </React.Fragment>
          ) : (
            !loading && (
              <div className="flex items-center gap-2">
                <Button asChild variant="ghost" size="sm">
                  <Link to="/account/login">Login</Link>
                </Button>
                <Button asChild size="sm">
                  <Link to="/account/create">Get Started</Link>
                </Button>
              </div>
            )
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
