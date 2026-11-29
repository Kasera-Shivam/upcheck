import { useParams } from "react-router";
import { usePublicMonitorStatus } from "@/hooks/monitor";
import {
  formatDateTime,
  formatDuration,
  formatRelativeTime,
} from "@/lib/date";
import { MonitorStatusBadge } from "@/components/MonitorStatusBadge";
import Logo from "@/components/Logo";
import { Loader2Icon, CheckCircle2Icon, AlertTriangleIcon } from "lucide-react";

const PublicStatus = () => {
  const { monitorId = "" } = useParams();
  const { data, isLoading, isError } = usePublicMonitorStatus(monitorId);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-zinc-800/80 py-4">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-5">
          <Logo />
          <span className="text-xs tracking-wider text-zinc-500 uppercase">
            Public Status Page
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-5 py-10">
        {isLoading ? (
          <div className="flex h-64 items-center justify-center">
            <Loader2Icon className="size-7 animate-spin text-zinc-500" />
          </div>
        ) : isError || !data ? (
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-10 text-center">
            <p className="text-base font-semibold text-zinc-200">
              Status page not found
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              This monitor may have been removed or the link is invalid.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex flex-col justify-between gap-4 rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-6 sm:flex-row sm:items-center">
              <div className="space-y-1">
                <h1 className="text-2xl font-bold tracking-tight text-zinc-100">
                  {data.monitor.name}
                </h1>
                <p className="text-xs text-zinc-400">
                  Checked every {data.monitor.intervalMinutes} minute(s) · Last
                  checked {formatRelativeTime(data.monitor.lastCheckedAt)}
                </p>
              </div>
              <MonitorStatusBadge status={data.monitor.status} />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-5">
                <p className="text-xs text-zinc-400">24h Uptime</p>
                <p className="mt-2 text-2xl font-bold text-emerald-400 tabular-nums">
                  {data.stats.uptimePercentage24h !== null
                    ? `${data.stats.uptimePercentage24h}%`
                    : "N/A"}
                </p>
              </div>
              <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-5">
                <p className="text-xs text-zinc-400">Avg Response Latency</p>
                <p className="mt-2 text-2xl font-bold text-zinc-100 tabular-nums">
                  {data.stats.avgResponseTimeMs24h !== null
                    ? `${data.stats.avgResponseTimeMs24h} ms`
                    : "N/A"}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-zinc-200">
                  Recent Heartbeats
                </h2>
                <span className="text-xs text-zinc-500">
                  Last {data.recentChecks.length} checks
                </span>
              </div>

              {data.recentChecks.length === 0 ? (
                <p className="py-6 text-center text-xs text-zinc-500">
                  No checks recorded yet.
                </p>
              ) : (
                <div className="flex h-9 items-end gap-1">
                  {[...data.recentChecks].reverse().map((chk, i) => (
                    <div
                      key={i}
                      title={`${chk.isUp ? "UP" : "DOWN"} · ${
                        chk.responseTimeMs ?? 0
                      }ms · ${formatDateTime(chk.checkedAt)}`}
                      className={`h-full flex-1 rounded-xs transition-opacity hover:opacity-80 ${
                        chk.isUp ? "bg-emerald-500" : "bg-rose-500"
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-5">
              <h2 className="mb-4 text-sm font-semibold text-zinc-200">
                Recent Incidents
              </h2>

              {data.recentIncidents.length === 0 ? (
                <div className="flex items-center gap-2 text-xs text-emerald-400">
                  <CheckCircle2Icon className="size-4" />
                  No recent downtime incidents reported.
                </div>
              ) : (
                <div className="space-y-3">
                  {data.recentIncidents.map((inc) => (
                    <div
                      key={inc.id}
                      className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-400">
                          <AlertTriangleIcon className="size-3.5" />
                          {inc.cause}
                        </span>
                        <span className="font-mono text-xs text-zinc-400">
                          {formatDuration(inc.durationSeconds)}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-zinc-500">
                        Started: {formatDateTime(inc.startedAt)}
                        {inc.resolvedAt
                          ? ` · Resolved: ${formatDateTime(inc.resolvedAt)}`
                          : " · Ongoing"}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default PublicStatus;
