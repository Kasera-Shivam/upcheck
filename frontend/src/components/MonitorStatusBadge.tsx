import type { MonitorStatus } from "@/@types";
import { cn } from "@/lib/utils";

const STATUS_MAP: Record<
  MonitorStatus,
  { label: string; dot: string; badge: string }
> = {
  up: {
    label: "Operational",
    dot: "bg-emerald-400",
    badge: "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",
  },
  down: {
    label: "Down",
    dot: "bg-rose-400",
    badge: "border-rose-500/20 bg-rose-500/10 text-rose-400",
  },
  paused: {
    label: "Paused",
    dot: "bg-zinc-400",
    badge: "border-zinc-700/80 bg-zinc-800/60 text-zinc-400",
  },
  pending: {
    label: "Pending",
    dot: "bg-amber-400",
    badge: "border-amber-500/20 bg-amber-500/10 text-amber-400",
  },
};

export const MonitorStatusBadge = ({ status }: { status: MonitorStatus }) => {
  const cfg = STATUS_MAP[status] ?? STATUS_MAP.pending;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        cfg.badge,
      )}
    >
      <span className={cn("size-1.5 rounded-full", cfg.dot)} />
      {cfg.label}
    </span>
  );
};
