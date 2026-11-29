import { cn } from "@/lib/utils";
import { ActivityIcon } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

type Props = {
  className?: string;
  showIcon?: boolean;
  showPlan?: boolean;
};

const Logo = ({ className, showIcon = true, showPlan = false }: Props) => {
  const { user } = useAuth();
  const planName = user?.plan?.name;
  const isPaid = Boolean(user?.plan && user.plan.slug !== "free");

  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 text-2xl font-extrabold tracking-tighter",
        className,
      )}
    >
      {showIcon && (
        <span className="flex size-7 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
          <ActivityIcon className="size-4" />
        </span>
      )}
      <span>UpCheck</span>
      {showPlan && planName && (
        <span
          className={cn(
            "rounded-md px-1.5 py-0.5 text-[10px] font-bold tracking-wider uppercase",
            isPaid
              ? "bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30"
              : "bg-zinc-800 text-zinc-400 ring-1 ring-zinc-700/80",
          )}
        >
          {planName}
        </span>
      )}
    </span>
  );
};

export default Logo;
