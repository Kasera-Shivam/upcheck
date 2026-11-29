import React from "react";
import { Link, useNavigate, useParams } from "react-router";
import {
  useMonitorDetails,
  useMonitorIncidents,
  useMonitorLogs,
  useToggleMonitor,
} from "@/hooks/monitor";
import { getMonitorIncidentsApi, getMonitorLogsApi } from "@/api/monitor";
import {
  formatDateTime,
  formatDuration,
  formatRelativeTime,
} from "@/lib/date";
import { downloadIncidentsPdf, downloadPingLogsPdf } from "@/lib/pdf";
import { MonitorStatusBadge } from "@/components/MonitorStatusBadge";
import MonitorFormDialog from "@/components/MonitorFormDialog";
import DeleteMonitorDialog from "@/components/DeleteMonitorDialog";
import StatCard from "@/components/StatCard";
import Pagination from "@/components/Pagination";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowLeftIcon,
  ActivityIcon,
  ClockIcon,
  GaugeIcon,
  GlobeIcon,
  PauseIcon,
  PlayIcon,
  PencilIcon,
  Trash2Icon,
  Loader2Icon,
  CheckCircle2Icon,
  XCircleIcon,
  FileTextIcon,
} from "lucide-react";
import { toast } from "sonner";

const MonitorDetails = () => {
  const { monitorId = "" } = useParams();
  const navigate = useNavigate();

  const { data, isLoading, isError } = useMonitorDetails(monitorId);
  const toggleMutation = useToggleMonitor();

  const [editOpen, setEditOpen] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [isExportingLogs, setIsExportingLogs] = React.useState(false);
  const [isExportingIncidents, setIsExportingIncidents] = React.useState(false);

  const [logPage, setLogPage] = React.useState(1);
  const [logStatus, setLogStatus] = React.useState<"all" | "up" | "down">("all");
  const logsQuery = useMonitorLogs(monitorId, {
    page: logPage,
    limit: 15,
    status: logStatus,
  });

  const [incPage, setIncPage] = React.useState(1);
  const incidentsQuery = useMonitorIncidents(monitorId, {
    page: incPage,
    limit: 10,
  });

  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2Icon className="size-7 animate-spin text-zinc-500" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="mx-auto max-w-2xl px-5 py-16 text-center">
        <p className="text-base font-semibold text-rose-400">
          Monitor not found or failed to load.
        </p>
        <Button asChild variant="outline" className="mt-4 border-zinc-800">
          <Link to="/">Back to Monitors</Link>
        </Button>
      </div>
    );
  }

  const { monitor, stats, recentLogs } = data;
  const chartData = [...recentLogs].reverse().map((l) => ({
    time: new Date(l.checkedAt).toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
    }),
    latency: l.responseTimeMs ?? 0,
    status: l.isUp ? "UP" : "DOWN",
  }));

  const handleExportLogsPdf = async () => {
    setIsExportingLogs(true);
    try {
      const res = await getMonitorLogsApi(monitor.id, {
        page: 1,
        limit: 50,
        status: logStatus,
      });
      if (!res.logs.length) {
        toast.error("No ping logs available to export.");
        return;
      }
      downloadPingLogsPdf(monitor, res.logs, logStatus);
      toast.success("Ping logs PDF downloaded.");
    } catch {
      toast.error("Failed to export ping logs PDF.");
    } finally {
      setIsExportingLogs(false);
    }
  };

  const handleExportIncidentsPdf = async () => {
    setIsExportingIncidents(true);
    try {
      const res = await getMonitorIncidentsApi(monitor.id, {
        page: 1,
        limit: 50,
      });
      if (!res.incidents.length) {
        toast.error("No incidents available to export.");
        return;
      }
      downloadIncidentsPdf(monitor, res.incidents);
      toast.success("Incidents PDF downloaded.");
    } catch {
      toast.error("Failed to export incidents PDF.");
    } finally {
      setIsExportingIncidents(false);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <Button asChild variant="ghost" size="sm" className="-ml-2.5 text-zinc-400">
            <Link to="/">
              <ArrowLeftIcon className="size-4" />
              Back to Monitors
            </Link>
          </Button>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-zinc-100">
              {monitor.name}
            </h1>
            <MonitorStatusBadge status={monitor.status} />
          </div>
          <p className="font-mono text-xs text-zinc-400">
            <span className="mr-2 rounded bg-zinc-800 px-1.5 py-0.5 text-zinc-200">
              {monitor.method}
            </span>
            {monitor.url}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            asChild
            variant="outline"
            size="sm"
            className="border-zinc-800 bg-zinc-900/60"
          >
            <Link to={`/status/${monitor.id}`} target="_blank">
              <GlobeIcon className="size-4" />
              Public Status
            </Link>
          </Button>

          <Button
            variant="outline"
            size="sm"
            className="border-zinc-800 bg-zinc-900/60"
            loading={toggleMutation.isPending}
            onClick={() => toggleMutation.mutate(monitor.id)}
          >
            {monitor.isActive ? (
              <>
                <PauseIcon className="size-4" />
                Pause
              </>
            ) : (
              <>
                <PlayIcon className="size-4" />
                Resume
              </>
            )}
          </Button>

          <Button
            variant="outline"
            size="sm"
            className="border-zinc-800 bg-zinc-900/60"
            onClick={() => setEditOpen(true)}
          >
            <PencilIcon className="size-4" />
            Edit
          </Button>

          <Button
            variant="destructive"
            size="sm"
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2Icon className="size-4" />
            Delete
          </Button>
        </div>
      </div>

      <div className="flex gap-4 overflow-x-auto pb-1">
        <StatCard title="Uptime (Last 24h)" icon={ActivityIcon}>
          <div className="text-2xl font-bold tracking-tight text-emerald-400 tabular-nums">
            {stats.uptimePercentage24h !== null
              ? `${stats.uptimePercentage24h}%`
              : "N/A"}
          </div>
          <p className="mt-1 text-xs text-zinc-500">
            Based on {stats.totalPings24h} check(s)
          </p>
        </StatCard>

        <StatCard title="Avg Response Time" icon={GaugeIcon}>
          <div className="text-2xl font-bold tracking-tight text-zinc-100 tabular-nums">
            {stats.avgResponseTimeMs24h !== null
              ? `${stats.avgResponseTimeMs24h} ms`
              : "N/A"}
          </div>
          <p className="mt-1 text-xs text-zinc-500">Last 24 hours average</p>
        </StatCard>

        <StatCard title="Check Interval" icon={ClockIcon}>
          <div className="text-2xl font-bold tracking-tight text-zinc-100 tabular-nums">
            approx {monitor.intervalMinutes}m
          </div>
          <p className="mt-1 text-xs text-zinc-500">
            Timeout {monitor.timeoutSeconds}s · Threshold{" "}
            {monitor.failureThreshold}
          </p>
        </StatCard>

        <StatCard title="Last Checked" icon={ActivityIcon}>
          <div className="text-2xl font-bold tracking-tight text-zinc-100">
            {formatRelativeTime(monitor.lastCheckedAt)}
          </div>
          <p className="mt-1 text-xs text-zinc-500">
            {formatDateTime(monitor.lastCheckedAt)}
          </p>
        </StatCard>
      </div>

      <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/30 p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-zinc-200">
              Response Latency (Recent Checks)
            </h2>
            <p className="text-xs text-zinc-500">
              HTTP response duration in milliseconds across the last{" "}
              {chartData.length} pings
            </p>
          </div>
        </div>

        {chartData.length === 0 ? (
          <div className="flex h-48 items-center justify-center text-xs text-zinc-500">
            Waiting for first background check...
          </div>
        ) : (
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="latencyGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                <XAxis
                  dataKey="time"
                  stroke="#71717a"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="#71717a"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  unit="ms"
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#09090b",
                    borderColor: "#27272a",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="latency"
                  stroke="#10b981"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#latencyGradient)"
                  name="Latency (ms)"
                  activeDot={{ r: 4, fill: "#10b981", stroke: "#09090b", strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <Tabs defaultValue="logs" className="w-full">
        <TabsList className="border border-zinc-800 bg-zinc-900/60">
          <TabsTrigger value="logs">Ping Logs</TabsTrigger>
          <TabsTrigger value="incidents">Incidents</TabsTrigger>
        </TabsList>

        <TabsContent value="logs" className="mt-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-zinc-400">
              Showing retained health check telemetry
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex gap-1.5">
                {(["all", "up", "down"] as const).map((st) => (
                  <Button
                    key={st}
                    size="sm"
                    variant={logStatus === st ? "default" : "outline"}
                    onClick={() => {
                      setLogStatus(st);
                      setLogPage(1);
                    }}
                    className="h-7 text-xs capitalize"
                  >
                    {st}
                  </Button>
                ))}
              </div>

              <Button
                type="button"
                size="sm"
                variant="outline"
                loading={isExportingLogs}
                onClick={handleExportLogsPdf}
                className="h-7 border-zinc-700 bg-zinc-900/70 text-xs text-zinc-200 hover:bg-zinc-800"
              >
                <FileTextIcon className="size-3.5 text-emerald-400" />
                Export PDF
              </Button>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-zinc-800/80 bg-zinc-900/30">
            <Table>
              <TableHeader>
                <TableRow className="border-zinc-800/80 hover:bg-transparent">
                  <TableHead className="pl-4 text-xs text-zinc-400">Result</TableHead>
                  <TableHead className="text-xs text-zinc-400">HTTP Status</TableHead>
                  <TableHead className="text-xs text-zinc-400">Latency</TableHead>
                  <TableHead className="text-xs text-zinc-400">Error / Note</TableHead>
                  <TableHead className="pr-4 text-right text-xs text-zinc-400">
                    Checked At
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logsQuery.isLoading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-32 text-center">
                      <Loader2Icon className="mx-auto size-5 animate-spin text-zinc-500" />
                    </TableCell>
                  </TableRow>
                ) : (logsQuery.data?.logs.length ?? 0) === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-32 text-center text-xs text-zinc-500">
                      No ping logs recorded yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  logsQuery.data?.logs.map((log) => (
                    <TableRow key={log.id} className="border-zinc-800/60">
                      <TableCell className="pl-4">
                        {log.isUp ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
                            <CheckCircle2Icon className="size-3.5" />
                            UP
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-400">
                            <XCircleIcon className="size-3.5" />
                            DOWN
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-zinc-300">
                        {log.statusCode ?? "—"}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-zinc-300">
                        {log.responseTimeMs !== null
                          ? `${log.responseTimeMs} ms`
                          : "—"}
                      </TableCell>
                      <TableCell className="max-w-xs truncate text-xs text-zinc-400">
                        {log.errorMessage ?? "OK"}
                      </TableCell>
                      <TableCell className="pr-4 text-right text-xs text-zinc-400">
                        {formatDateTime(log.checkedAt)}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          <Pagination
            page={logPage}
            totalPages={logsQuery.data?.pagination.totalPages ?? 1}
            onPageChange={setLogPage}
          />
        </TabsContent>

        <TabsContent value="incidents" className="mt-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-zinc-400">
              Downtime incidents and recovery history
            </p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              loading={isExportingIncidents}
              onClick={handleExportIncidentsPdf}
              className="h-7 border-zinc-700 bg-zinc-900/70 text-xs text-zinc-200 hover:bg-zinc-800"
            >
              <FileTextIcon className="size-3.5 text-emerald-400" />
              Export PDF
            </Button>
          </div>

          <div className="overflow-hidden rounded-xl border border-zinc-800/80 bg-zinc-900/30">
            <Table>
              <TableHeader>
                <TableRow className="border-zinc-800/80 hover:bg-transparent">
                  <TableHead className="pl-4 text-xs text-zinc-400">Status</TableHead>
                  <TableHead className="text-xs text-zinc-400">Root Cause</TableHead>
                  <TableHead className="text-xs text-zinc-400">Started</TableHead>
                  <TableHead className="text-xs text-zinc-400">Duration</TableHead>
                  <TableHead className="pr-4 text-right text-xs text-zinc-400">
                    Resolved At
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {incidentsQuery.isLoading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-32 text-center">
                      <Loader2Icon className="mx-auto size-5 animate-spin text-zinc-500" />
                    </TableCell>
                  </TableRow>
                ) : (incidentsQuery.data?.incidents.length ?? 0) === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-32 text-center text-xs text-zinc-500">
                      Zero incidents recorded — 100% clean history!
                    </TableCell>
                  </TableRow>
                ) : (
                  incidentsQuery.data?.incidents.map((inc) => (
                    <TableRow key={inc.id} className="border-zinc-800/60">
                      <TableCell className="pl-4">
                        {inc.resolvedAt ? (
                          <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs font-medium text-emerald-400">
                            Resolved
                          </span>
                        ) : (
                          <span className="rounded-full bg-rose-500/10 px-2 py-0.5 text-xs font-medium text-rose-400">
                            Ongoing
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="max-w-sm truncate text-xs text-zinc-200">
                        {inc.cause}
                      </TableCell>
                      <TableCell className="text-xs text-zinc-400">
                        {formatDateTime(inc.startedAt)}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-zinc-300">
                        {formatDuration(inc.durationSeconds)}
                      </TableCell>
                      <TableCell className="pr-4 text-right text-xs text-zinc-400">
                        {inc.resolvedAt ? formatDateTime(inc.resolvedAt) : "Active"}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          <Pagination
            page={incPage}
            totalPages={incidentsQuery.data?.pagination.totalPages ?? 1}
            onPageChange={setIncPage}
          />
        </TabsContent>
      </Tabs>

      <MonitorFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        monitor={monitor}
      />

      <DeleteMonitorDialog
        monitor={monitor}
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        onDeleted={() => navigate("/", { replace: true })}
      />
    </div>
  );
};

export default MonitorDetails;
