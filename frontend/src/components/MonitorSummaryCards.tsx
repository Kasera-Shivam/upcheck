import type { Monitor } from "@/@types";
import { useAuth } from "@/context/AuthContext";
import StatCard from "./StatCard";
import {
  ActivityIcon,
  CheckCircle2Icon,
  AlertTriangleIcon,
  SparklesIcon,
} from "lucide-react";

type Props = {
  monitors: Monitor[];
  totalItems: number;
  isLoading: boolean;
};

const MonitorSummaryCards = ({ monitors, totalItems, isLoading }: Props) => {
  const { user } = useAuth();
  const upCount = monitors.filter((m) => m.status === "up").length;
  const downCount = monitors.filter((m) => m.status === "down").length;
  const maxMonitors = user?.plan?.maxMonitors ?? 3;
  const planName = user?.plan?.name ?? "Free";
  const usagePct = Math.min(100, Math.round((totalItems / maxMonitors) * 100));

  return (
    <div className="flex gap-4 overflow-x-auto px-5 pb-4">
      <StatCard title="Total Monitors" icon={ActivityIcon} isLoading={isLoading}>
        <div className="text-2xl font-bold tracking-tight text-zinc-100 tabular-nums">
          {totalItems}
        </div>
        <p className="mt-1 text-xs text-zinc-500">
          of {maxMonitors} monitors allowed
        </p>
      </StatCard>

      <StatCard title="Operational" icon={CheckCircle2Icon} isLoading={isLoading}>
        <div className="text-2xl font-bold tracking-tight text-emerald-400 tabular-nums">
          {upCount}
        </div>
        <p className="mt-1 text-xs text-zinc-500">
          Healthy on current page
        </p>
      </StatCard>

      <StatCard title="Down / Alerts" icon={AlertTriangleIcon} isLoading={isLoading}>
        <div
          className={`text-2xl font-bold tracking-tight tabular-nums ${
            downCount > 0 ? "text-rose-400" : "text-zinc-100"
          }`}
        >
          {downCount}
        </div>
        <p className="mt-1 text-xs text-zinc-500">
          {downCount > 0 ? "Requires attention" : "All systems normal"}
        </p>
      </StatCard>

      <StatCard title="Active Plan" icon={SparklesIcon} isLoading={false}>
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-bold tracking-tight text-zinc-100">
            {planName}
          </span>
          <span className="text-xs text-zinc-400">
            ({user?.plan?.minIntervalMinutes ?? 5}m interval)
          </span>
        </div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all"
            style={{ width: `${usagePct}%` }}
          />
        </div>
      </StatCard>
    </div>
  );
};

export default MonitorSummaryCards;
