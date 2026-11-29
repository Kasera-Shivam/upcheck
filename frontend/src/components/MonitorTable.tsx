import React from "react";
import { Link } from "react-router";
import type { Monitor } from "@/@types";
import { useToggleMonitor } from "@/hooks/monitor";
import { formatRelativeTime } from "@/lib/date";
import { MonitorStatusBadge } from "./MonitorStatusBadge";
import Pagination from "./Pagination";
import MonitorFormDialog from "./MonitorFormDialog";
import DeleteMonitorDialog from "./DeleteMonitorDialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { Button } from "./ui/button";
import {
  MoreHorizontalIcon,
  ExternalLinkIcon,
  PencilIcon,
  PauseIcon,
  PlayIcon,
  Trash2Icon,
  GlobeIcon,
  ActivityIcon,
  Loader2Icon,
} from "lucide-react";

type Props = {
  data: Monitor[];
  isLoading: boolean;
  isError: boolean;
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
};

const MonitorTable = ({
  data,
  isLoading,
  isError,
  page,
  totalPages,
  onPageChange,
}: Props) => {
  const toggleMutation = useToggleMonitor();
  const [editMonitor, setEditMonitor] = React.useState<Monitor | null>(null);
  const [deleteMonitor, setDeleteMonitor] = React.useState<Monitor | null>(null);

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center rounded-xl border border-zinc-800/80 bg-zinc-900/30">
        <Loader2Icon className="size-6 animate-spin text-zinc-500" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-zinc-800/80 bg-zinc-900/30 text-center">
        <p className="text-sm font-medium text-rose-400">
          Failed to load monitors.
        </p>
        <p className="mt-1 text-xs text-zinc-500">
          Please refresh the page or check your backend connection.
        </p>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-zinc-800/80 bg-zinc-900/30 p-6 text-center">
        <div className="flex size-11 items-center justify-center rounded-xl bg-zinc-800/70 text-zinc-400">
          <ActivityIcon className="size-5" />
        </div>
        <h3 className="mt-3 text-sm font-semibold text-zinc-200">
          No monitors found
        </h3>
        <p className="mt-1 max-w-sm text-xs text-zinc-500">
          Click &ldquo;New Monitor&rdquo; in the top right to start tracking your first API endpoint or website.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="text-xs text-zinc-400">
        Showing page <strong className="text-zinc-200">{page}</strong> of{" "}
        <strong className="text-zinc-200">{totalPages}</strong>
      </div>

      <div className="hidden overflow-hidden rounded-xl border border-zinc-800/80 bg-zinc-900/30 md:block">
        <Table>
          <TableHeader>
            <TableRow className="border-zinc-800/80 hover:bg-transparent">
              <TableHead className="pl-4 text-xs font-semibold tracking-wider text-zinc-400 uppercase">
                Monitor
              </TableHead>
              <TableHead className="text-xs font-semibold tracking-wider text-zinc-400 uppercase">
                Status
              </TableHead>
              <TableHead className="text-xs font-semibold tracking-wider text-zinc-400 uppercase">
                Method & Interval
              </TableHead>
              <TableHead className="text-xs font-semibold tracking-wider text-zinc-400 uppercase">
                Last Checked
              </TableHead>
              <TableHead className="pr-4 text-right text-xs font-semibold tracking-wider text-zinc-400 uppercase">
                Actions
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((monitor) => (
              <TableRow
                key={monitor.id}
                className="border-zinc-800/60 hover:bg-zinc-900/60"
              >
                <TableCell className="py-3.5 pl-4">
                  <div className="flex flex-col">
                    <Link
                      to={`/monitors/${monitor.id}`}
                      className="font-medium text-zinc-100 hover:underline"
                    >
                      {monitor.name}
                    </Link>
                    <span className="max-w-md truncate font-mono text-xs text-zinc-500">
                      {monitor.url}
                    </span>
                  </div>
                </TableCell>

                <TableCell>
                  <MonitorStatusBadge status={monitor.status} />
                </TableCell>

                <TableCell>
                  <div className="flex items-center gap-2 text-xs text-zinc-300">
                    <span className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-zinc-300">
                      {monitor.method}
                    </span>
                    <span className="text-zinc-400">
                      Every {monitor.intervalMinutes}m
                    </span>
                  </div>
                </TableCell>

                <TableCell className="text-xs text-zinc-400">
                  {formatRelativeTime(monitor.lastCheckedAt)}
                </TableCell>

                <TableCell className="pr-4 text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon-sm">
                        <MoreHorizontalIcon className="size-4 text-zinc-400" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                      align="end"
                      className="w-48 border-zinc-800 bg-zinc-950"
                    >
                      <DropdownMenuItem asChild>
                        <Link
                          to={`/monitors/${monitor.id}`}
                          className="cursor-pointer"
                        >
                          <ActivityIcon className="size-4" />
                          View Telemetry
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link
                          to={`/status/${monitor.id}`}
                          target="_blank"
                          className="cursor-pointer"
                        >
                          <GlobeIcon className="size-4" />
                          Public Status Page
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <a
                          href={monitor.url}
                          target="_blank"
                          rel="noreferrer"
                          className="cursor-pointer"
                        >
                          <ExternalLinkIcon className="size-4" />
                          Open Endpoint
                        </a>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator className="bg-zinc-800" />
                      <DropdownMenuItem
                        onClick={() => setEditMonitor(monitor)}
                        className="cursor-pointer"
                      >
                        <PencilIcon className="size-4" />
                        Edit Monitor
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => toggleMutation.mutate(monitor.id)}
                        className="cursor-pointer"
                      >
                        {monitor.isActive ? (
                          <>
                            <PauseIcon className="size-4" />
                            Pause Monitoring
                          </>
                        ) : (
                          <>
                            <PlayIcon className="size-4" />
                            Resume Monitoring
                          </>
                        )}
                      </DropdownMenuItem>
                      <DropdownMenuSeparator className="bg-zinc-800" />
                      <DropdownMenuItem
                        variant="destructive"
                        onClick={() => setDeleteMonitor(monitor)}
                        className="cursor-pointer"
                      >
                        <Trash2Icon className="size-4" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="space-y-3 md:hidden">
        {data.map((monitor) => (
          <div
            key={monitor.id}
            className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <Link
                  to={`/monitors/${monitor.id}`}
                  className="block truncate font-semibold text-zinc-100"
                >
                  {monitor.name}
                </Link>
                <p className="mt-0.5 truncate font-mono text-xs text-zinc-500">
                  {monitor.url}
                </p>
              </div>
              <MonitorStatusBadge status={monitor.status} />
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-zinc-800/70 pt-3 text-xs text-zinc-400">
              <span>
                {monitor.method} · Every {monitor.intervalMinutes}m
              </span>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => toggleMutation.mutate(monitor.id)}
                >
                  {monitor.isActive ? "Pause" : "Resume"}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setEditMonitor(monitor)}
                >
                  Edit
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <Pagination
        page={page}
        totalPages={totalPages}
        onPageChange={onPageChange}
      />

      <MonitorFormDialog
        open={Boolean(editMonitor)}
        onOpenChange={(open) => !open && setEditMonitor(null)}
        monitor={editMonitor}
      />

      <DeleteMonitorDialog
        monitor={deleteMonitor}
        open={Boolean(deleteMonitor)}
        onOpenChange={(open) => !open && setDeleteMonitor(null)}
      />
    </div>
  );
};

export default MonitorTable;
