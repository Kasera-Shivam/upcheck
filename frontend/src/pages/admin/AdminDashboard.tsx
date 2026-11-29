import React from "react";
import { useNavigate } from "react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createAdminPlanApi,
  getAdminMonitorsApi,
  getAdminOverviewApi,
  getAdminPaymentsApi,
  getAdminPlansApi,
  getAdminUsersApi,
  updateAdminPlanApi,
} from "@/api/admin";
import { useAdmin } from "@/context/AdminContext";
import type { Currency, MonitorStatus, PaymentStatus } from "@/@types";
import { formatDateTime } from "@/lib/date";
import { getErrorMessage } from "@/lib/error";
import Logo from "@/components/Logo";
import StatCard from "@/components/StatCard";
import Pagination from "@/components/Pagination";
import { MonitorStatusBadge } from "@/components/MonitorStatusBadge";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  ActivityIcon,
  CreditCardIcon,
  EyeOffIcon,
  LayersIcon,
  Loader2Icon,
  LogOutIcon,
  PlusIcon,
  ShieldCheckIcon,
  UsersIcon,
} from "lucide-react";
import { toast } from "sonner";

const AdminDashboard = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { admin, loading: authLoading, logoutAdmin } = useAdmin();

  const [userPage, setUserPage] = React.useState(1);
  const [userSearch, setUserSearch] = React.useState("");

  const [monPage, setMonPage] = React.useState(1);
  const [monSearch, setMonSearch] = React.useState("");
  const [monStatus, setMonStatus] = React.useState<"all" | MonitorStatus>("all");

  const [payPage, setPayPage] = React.useState(1);
  const [payStatus, setPayStatus] = React.useState<"all" | PaymentStatus>("all");

  const [addPlanOpen, setAddPlanOpen] = React.useState(false);
  const [creatingPlan, setCreatingPlan] = React.useState(false);
  const [togglingPlanId, setTogglingPlanId] = React.useState<string | null>(
    null,
  );

  const [planForm, setPlanForm] = React.useState({
    name: "",
    slug: "",
    description: "",
    priceMonthly: 0,
    currency: "INR" as Currency,
    maxMonitors: 5,
    minIntervalMinutes: 5,
    logRetentionDays: 7,
    webhookAlertsEnabled: false,
    isActive: true,
  });

  React.useEffect(() => {
    if (!authLoading && !admin) {
      navigate("/admin/login", { replace: true });
    }
  }, [authLoading, admin, navigate]);

  const overviewQuery = useQuery({
    queryKey: ["admin-overview"],
    queryFn: getAdminOverviewApi,
    enabled: Boolean(admin),
  });

  const usersQuery = useQuery({
    queryKey: ["admin-users", userPage, userSearch],
    queryFn: () =>
      getAdminUsersApi({
        page: userPage,
        limit: 12,
        search: userSearch.trim() || undefined,
      }),
    enabled: Boolean(admin),
  });

  const monitorsQuery = useQuery({
    queryKey: ["admin-monitors", monPage, monSearch, monStatus],
    queryFn: () =>
      getAdminMonitorsApi({
        page: monPage,
        limit: 15,
        search: monSearch.trim() || undefined,
        status: monStatus === "all" ? undefined : monStatus,
      }),
    enabled: Boolean(admin),
  });

  const plansQuery = useQuery({
    queryKey: ["admin-plans"],
    queryFn: getAdminPlansApi,
    enabled: Boolean(admin),
  });

  const paymentsQuery = useQuery({
    queryKey: ["admin-payments", payPage, payStatus],
    queryFn: () =>
      getAdminPaymentsApi({
        page: payPage,
        limit: 12,
        status: payStatus,
      }),
    enabled: Boolean(admin),
  });

  if (authLoading || !admin) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2Icon className="size-7 animate-spin text-zinc-500" />
      </div>
    );
  }

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingPlan(true);
    try {
      const res = await createAdminPlanApi({
        ...planForm,
        slug: planForm.slug.trim().toLowerCase(),
        description: planForm.description.trim() || undefined,
      });
      toast.success(res.message);
      setAddPlanOpen(false);
      setPlanForm({
        name: "",
        slug: "",
        description: "",
        priceMonthly: 0,
        currency: "INR",
        maxMonitors: 5,
        minIntervalMinutes: 5,
        logRetentionDays: 7,
        webhookAlertsEnabled: false,
        isActive: true,
      });
      void queryClient.invalidateQueries({ queryKey: ["admin-plans"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
      void queryClient.invalidateQueries({ queryKey: ["plans"] });
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to create plan."));
    } finally {
      setCreatingPlan(false);
    }
  };

  const handleTogglePlanActive = async (planId: string, currentActive: boolean) => {
    setTogglingPlanId(planId);
    try {
      const res = await updateAdminPlanApi(planId, { isActive: !currentActive });
      toast.success(res.message);
      void queryClient.invalidateQueries({ queryKey: ["admin-plans"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
      void queryClient.invalidateQueries({ queryKey: ["plans"] });
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to update plan."));
    } finally {
      setTogglingPlanId(null);
    }
  };

  const ov = overviewQuery.data;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-zinc-800/80 bg-zinc-950/80">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <div className="flex items-center gap-3">
            <Logo />
            <span className="rounded-md border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold tracking-wider text-emerald-400 uppercase">
              Admin Panel
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-xs font-medium text-zinc-200">{admin.name}</p>
              <p className="text-[11px] text-zinc-500">{admin.email}</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="border-zinc-800"
              onClick={async () => {
                await logoutAdmin();
                navigate("/admin/login", { replace: true });
              }}
            >
              <LogOutIcon className="size-3.5" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-6">
        <Tabs defaultValue="overview" className="w-full">
          <TabsList className="border border-zinc-800 bg-zinc-900/60">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="users">Users</TabsTrigger>
            <TabsTrigger value="monitors">Monitors</TabsTrigger>
            <TabsTrigger value="plans">Plans</TabsTrigger>
            <TabsTrigger value="payments">Payments</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="mt-5 space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                title="Total Users"
                icon={UsersIcon}
                isLoading={overviewQuery.isLoading}
              >
                <div className="text-2xl font-bold text-zinc-100 tabular-nums">
                  {ov?.users.total ?? 0}
                </div>
                <p className="mt-1 text-xs text-zinc-500">
                  {ov?.users.verified ?? 0} verified accounts
                </p>
              </StatCard>

              <StatCard
                title="Total Monitors"
                icon={ActivityIcon}
                isLoading={overviewQuery.isLoading}
              >
                <div className="text-2xl font-bold text-zinc-100 tabular-nums">
                  {ov?.monitors.total ?? 0}
                </div>
                <p className="mt-1 text-xs text-zinc-500">
                  {ov?.monitors.up ?? 0} UP · {ov?.monitors.down ?? 0} DOWN ·{" "}
                  {ov?.monitors.paused ?? 0} Paused
                </p>
              </StatCard>

              <StatCard
                title="Subscription Plans"
                icon={LayersIcon}
                isLoading={overviewQuery.isLoading}
              >
                <div className="text-2xl font-bold text-zinc-100 tabular-nums">
                  {ov?.plans.active ?? 0} / {ov?.plans.total ?? 0}
                </div>
                <p className="mt-1 text-xs text-zinc-500">
                  Active plans available
                </p>
              </StatCard>

              <StatCard
                title="Successful Revenue"
                icon={CreditCardIcon}
                isLoading={overviewQuery.isLoading}
              >
                <div className="text-2xl font-bold text-emerald-400 tabular-nums">
                  ₹{(ov?.revenue.totalInr ?? 0).toLocaleString("en-IN")}
                </div>
                <p className="mt-1 text-xs text-zinc-500">
                  {ov?.revenue.successfulPayments ?? 0} completed payment(s)
                </p>
              </StatCard>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/30 p-4">
                <h3 className="mb-3 text-sm font-semibold text-zinc-200">
                  Recent Payments
                </h3>
                <div className="divide-y divide-zinc-800/60 text-xs">
                  {(ov?.recentPayments.length ?? 0) === 0 ? (
                    <p className="py-6 text-center text-zinc-500">
                      No payments recorded yet.
                    </p>
                  ) : (
                    ov?.recentPayments.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between py-2.5"
                      >
                        <div>
                          <p className="font-medium text-zinc-200">
                            {p.userName} · {p.planName}
                          </p>
                          <p className="text-[11px] text-zinc-500">
                            {formatDateTime(p.createdAt)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-mono font-semibold text-zinc-100 tabular-nums">
                            {p.currency === "INR" ? "₹" : "$"}
                            {p.amount}
                          </p>
                          <span className="text-[11px] capitalize text-zinc-400">
                            {p.status}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/30 p-4">
                <h3 className="mb-3 text-sm font-semibold text-zinc-200">
                  Recent Incidents
                </h3>
                <div className="divide-y divide-zinc-800/60 text-xs">
                  {(ov?.recentIncidents.length ?? 0) === 0 ? (
                    <p className="py-6 text-center text-zinc-500">
                      No incidents recorded across platform.
                    </p>
                  ) : (
                    ov?.recentIncidents.map((inc) => (
                      <div
                        key={inc.id}
                        className="flex items-center justify-between gap-2 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-zinc-200">
                            {inc.monitorName} ({inc.ownerName})
                          </p>
                          <p className="truncate text-[11px] text-rose-400">
                            {inc.cause}
                          </p>
                        </div>
                        <span className="shrink-0 text-[11px] text-zinc-500">
                          {inc.resolvedAt ? "Resolved" : "Ongoing"}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="users" className="mt-5 space-y-4">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <Input
                placeholder="Search users by name or email..."
                value={userSearch}
                onChange={(e) => {
                  setUserSearch(e.target.value);
                  setUserPage(1);
                }}
                className="max-w-sm border-zinc-800 bg-zinc-900/60"
              />
              <span className="text-xs text-zinc-400">
                Total Users: {usersQuery.data?.pagination.totalItems ?? 0}
              </span>
            </div>

            <div className="overflow-hidden rounded-xl border border-zinc-800/80 bg-zinc-900/30">
              <Table>
                <TableHeader>
                  <TableRow className="border-zinc-800/80 hover:bg-transparent">
                    <TableHead className="pl-4 text-xs text-zinc-400">
                      User
                    </TableHead>
                    <TableHead className="text-xs text-zinc-400">Plan</TableHead>
                    <TableHead className="text-xs text-zinc-400">
                      Monitors
                    </TableHead>
                    <TableHead className="text-xs text-zinc-400">
                      Verified
                    </TableHead>
                    <TableHead className="pr-4 text-right text-xs text-zinc-400">
                      Joined
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {usersQuery.isLoading ? (
                    <TableRow>
                      <TableCell colSpan={5} className="h-32 text-center">
                        <Loader2Icon className="mx-auto size-5 animate-spin text-zinc-500" />
                      </TableCell>
                    </TableRow>
                  ) : (usersQuery.data?.users.length ?? 0) === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={5}
                        className="h-32 text-center text-xs text-zinc-500"
                      >
                        No users found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    usersQuery.data?.users.map((u) => (
                      <TableRow key={u.id} className="border-zinc-800/60">
                        <TableCell className="pl-4">
                          <div>
                            <p className="text-xs font-medium text-zinc-100">
                              {u.name}
                            </p>
                            <p className="text-[11px] text-zinc-500">
                              {u.email}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="rounded-full border border-zinc-700 bg-zinc-800/70 px-2.5 py-0.5 text-xs font-medium text-zinc-200">
                            {u.planName}
                          </span>
                        </TableCell>
                        <TableCell className="font-mono text-xs text-zinc-300 tabular-nums">
                          {u.monitorCount}
                        </TableCell>
                        <TableCell className="text-xs">
                          {u.isEmailVerified ? (
                            <span className="text-emerald-400">Verified</span>
                          ) : (
                            <span className="text-zinc-500">Pending</span>
                          )}
                        </TableCell>
                        <TableCell className="pr-4 text-right text-xs text-zinc-400">
                          {formatDateTime(u.createdAt)}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>

            <Pagination
              page={userPage}
              totalPages={usersQuery.data?.pagination.totalPages ?? 1}
              onPageChange={setUserPage}
            />
          </TabsContent>

          <TabsContent value="monitors" className="mt-5 space-y-4">
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-4 py-2.5 text-xs text-emerald-300">
              <EyeOffIcon className="size-4 shrink-0 text-emerald-400" />
              <span>
                Privacy Mode Active: Target API URLs, alert emails, and webhook
                URLs are hidden from admin views and API responses.
              </span>
            </div>

            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div className="flex flex-1 flex-wrap gap-2">
                <Input
                  placeholder="Search by monitor or owner name..."
                  value={monSearch}
                  onChange={(e) => {
                    setMonSearch(e.target.value);
                    setMonPage(1);
                  }}
                  className="max-w-xs border-zinc-800 bg-zinc-900/60"
                />
                <Select
                  value={monStatus}
                  onValueChange={(v) => {
                    setMonStatus(v as "all" | MonitorStatus);
                    setMonPage(1);
                  }}
                >
                  <SelectTrigger className="h-10 w-36 border-zinc-800 bg-zinc-900/60 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="border-zinc-800 bg-zinc-950">
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="up">Operational</SelectItem>
                    <SelectItem value="down">Down</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="paused">Paused</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <span className="text-xs text-zinc-400">
                Total Monitors: {monitorsQuery.data?.pagination.totalItems ?? 0}
              </span>
            </div>

            <div className="overflow-hidden rounded-xl border border-zinc-800/80 bg-zinc-900/30">
              <Table>
                <TableHeader>
                  <TableRow className="border-zinc-800/80 hover:bg-transparent">
                    <TableHead className="pl-4 text-xs text-zinc-400">
                      Monitor Name
                    </TableHead>
                    <TableHead className="text-xs text-zinc-400">
                      Owner
                    </TableHead>
                    <TableHead className="text-xs text-zinc-400">
                      Status
                    </TableHead>
                    <TableHead className="text-xs text-zinc-400">
                      Method &amp; Interval
                    </TableHead>
                    <TableHead className="pr-4 text-right text-xs text-zinc-400">
                      Last Checked
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {monitorsQuery.isLoading ? (
                    <TableRow>
                      <TableCell colSpan={5} className="h-32 text-center">
                        <Loader2Icon className="mx-auto size-5 animate-spin text-zinc-500" />
                      </TableCell>
                    </TableRow>
                  ) : (monitorsQuery.data?.monitors.length ?? 0) === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={5}
                        className="h-32 text-center text-xs text-zinc-500"
                      >
                        No monitors found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    monitorsQuery.data?.monitors.map((m) => (
                      <TableRow key={m.id} className="border-zinc-800/60">
                        <TableCell className="pl-4 text-xs font-medium text-zinc-100">
                          {m.name}
                        </TableCell>
                        <TableCell className="text-xs text-zinc-300">
                          {m.ownerName}
                        </TableCell>
                        <TableCell>
                          <MonitorStatusBadge status={m.status} />
                        </TableCell>
                        <TableCell className="font-mono text-xs text-zinc-400">
                          {m.method} · Every {m.intervalMinutes}m
                        </TableCell>
                        <TableCell className="pr-4 text-right text-xs text-zinc-400">
                          {formatDateTime(m.lastCheckedAt)}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>

            <Pagination
              page={monPage}
              totalPages={monitorsQuery.data?.pagination.totalPages ?? 1}
              onPageChange={setMonPage}
            />
          </TabsContent>

          <TabsContent value="plans" className="mt-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs text-zinc-400">
                <ShieldCheckIcon className="size-4 text-emerald-400" />
                <span>
                  Seeded plans remain preserved; you can also create new plans
                  or toggle plan availability.
                </span>
              </div>
              <Button size="sm" onClick={() => setAddPlanOpen(true)}>
                <PlusIcon className="size-4" />
                Add Plan
              </Button>
            </div>

            <div className="overflow-hidden rounded-xl border border-zinc-800/80 bg-zinc-900/30">
              <Table>
                <TableHeader>
                  <TableRow className="border-zinc-800/80 hover:bg-transparent">
                    <TableHead className="pl-4 text-xs text-zinc-400">
                      Plan
                    </TableHead>
                    <TableHead className="text-xs text-zinc-400">
                      Price / mo
                    </TableHead>
                    <TableHead className="text-xs text-zinc-400">
                      Limits
                    </TableHead>
                    <TableHead className="text-xs text-zinc-400">
                      Webhooks
                    </TableHead>
                    <TableHead className="text-xs text-zinc-400">
                      State
                    </TableHead>
                    <TableHead className="pr-4 text-right text-xs text-zinc-400">
                      Action
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {plansQuery.isLoading ? (
                    <TableRow>
                      <TableCell colSpan={6} className="h-32 text-center">
                        <Loader2Icon className="mx-auto size-5 animate-spin text-zinc-500" />
                      </TableCell>
                    </TableRow>
                  ) : (plansQuery.data?.length ?? 0) === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="py-10 text-center">
                        <div className="mx-auto flex max-w-sm flex-col items-center gap-2">
                          <p className="text-xs font-medium text-zinc-200">
                            No plans found in database
                          </p>
                          <p className="text-[11px] text-zinc-500">
                            Click &ldquo;Add Plan&rdquo; above to create your first plan tier or run <code className="rounded bg-zinc-800 px-1 py-0.5 text-zinc-300">bun run src/scripts/plan.script.ts</code>.
                          </p>
                          <Button
                            size="xs"
                            className="mt-1"
                            onClick={() => setAddPlanOpen(true)}
                          >
                            <PlusIcon className="size-3.5" />
                            Add Plan
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    plansQuery.data?.map((pl) => (
                      <TableRow key={pl.id} className="border-zinc-800/60">
                        <TableCell className="pl-4">
                          <div className="text-xs font-semibold text-zinc-100">
                            {pl.name}{" "}
                            <span className="ml-1 font-mono text-[11px] font-normal text-zinc-500">
                              ({pl.slug})
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="font-mono text-xs text-zinc-200 tabular-nums">
                          {pl.currency === "INR" ? "₹" : "$"}
                          {pl.priceMonthly}
                        </TableCell>
                        <TableCell className="text-xs text-zinc-400">
                          {pl.maxMonitors} monitors · {pl.minIntervalMinutes}m
                          min · {pl.logRetentionDays}d logs
                        </TableCell>
                        <TableCell className="text-xs text-zinc-300">
                          {pl.webhookAlertsEnabled ? "Enabled" : "Disabled"}
                        </TableCell>
                        <TableCell>
                          <span
                            className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                              pl.isActive
                                ? "bg-emerald-500/10 text-emerald-400"
                                : "bg-zinc-800 text-zinc-400"
                            }`}
                          >
                            {pl.isActive ? "Active" : "Inactive"}
                          </span>
                        </TableCell>
                        <TableCell className="pr-4 text-right">
                          {pl.slug === "free" ? (
                            <span className="text-[11px] font-medium text-emerald-400/90">
                              Always Active
                            </span>
                          ) : (
                            <Button
                              size="xs"
                              variant="outline"
                              className="border-zinc-800"
                              loading={togglingPlanId === pl.id}
                              onClick={() =>
                                handleTogglePlanActive(pl.id, pl.isActive)
                              }
                            >
                              {pl.isActive ? "Disable" : "Enable"}
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          <TabsContent value="payments" className="mt-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex gap-1.5">
                {(
                  ["all", "success", "failed", "cancelled", "pending"] as const
                ).map((st) => (
                  <Button
                    key={st}
                    size="sm"
                    variant={payStatus === st ? "default" : "outline"}
                    onClick={() => {
                      setPayStatus(st);
                      setPayPage(1);
                    }}
                    className="h-7 text-xs capitalize"
                  >
                    {st}
                  </Button>
                ))}
              </div>
              <span className="text-xs text-zinc-400">
                Records: {paymentsQuery.data?.pagination.totalItems ?? 0}
              </span>
            </div>

            <div className="overflow-hidden rounded-xl border border-zinc-800/80 bg-zinc-900/30">
              <Table>
                <TableHeader>
                  <TableRow className="border-zinc-800/80 hover:bg-transparent">
                    <TableHead className="pl-4 text-xs text-zinc-400">
                      Customer
                    </TableHead>
                    <TableHead className="text-xs text-zinc-400">Plan</TableHead>
                    <TableHead className="text-xs text-zinc-400">
                      Amount
                    </TableHead>
                    <TableHead className="text-xs text-zinc-400">
                      Status
                    </TableHead>
                    <TableHead className="pr-4 text-right text-xs text-zinc-400">
                      Date
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paymentsQuery.isLoading ? (
                    <TableRow>
                      <TableCell colSpan={5} className="h-32 text-center">
                        <Loader2Icon className="mx-auto size-5 animate-spin text-zinc-500" />
                      </TableCell>
                    </TableRow>
                  ) : (paymentsQuery.data?.payments.length ?? 0) === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={5}
                        className="h-32 text-center text-xs text-zinc-500"
                      >
                        No payment records found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    paymentsQuery.data?.payments.map((p) => (
                      <TableRow key={p.id} className="border-zinc-800/60">
                        <TableCell className="pl-4">
                          <p className="text-xs font-medium text-zinc-100">
                            {p.userName}
                          </p>
                          <p className="text-[11px] text-zinc-500">
                            {p.userEmail}
                          </p>
                        </TableCell>
                        <TableCell className="text-xs text-zinc-200">
                          {p.planName}
                        </TableCell>
                        <TableCell className="font-mono text-xs text-zinc-200 tabular-nums">
                          {p.currency === "INR" ? "₹" : "$"}
                          {p.amount}
                        </TableCell>
                        <TableCell className="text-xs capitalize text-zinc-300">
                          {p.status}
                        </TableCell>
                        <TableCell className="pr-4 text-right text-xs text-zinc-400">
                          {formatDateTime(p.createdAt)}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>

            <Pagination
              page={payPage}
              totalPages={paymentsQuery.data?.pagination.totalPages ?? 1}
              onPageChange={setPayPage}
            />
          </TabsContent>
        </Tabs>
      </main>

      <Dialog
        open={addPlanOpen}
        onOpenChange={(open) => !creatingPlan && setAddPlanOpen(open)}
      >
        <DialogContent className="border-zinc-800 bg-zinc-950 sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create Subscription Plan</DialogTitle>
            <DialogDescription>
              Add a new plan tier with monitor quota and interval rules.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreatePlan} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="plan-name">Plan Name</Label>
                <Input
                  id="plan-name"
                  required
                  placeholder="Team"
                  value={planForm.name}
                  onChange={(e) =>
                    setPlanForm((s) => ({ ...s, name: e.target.value }))
                  }
                  className="border-zinc-800 bg-zinc-900/60"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="plan-slug">Slug</Label>
                <Input
                  id="plan-slug"
                  required
                  placeholder="team"
                  value={planForm.slug}
                  onChange={(e) =>
                    setPlanForm((s) => ({ ...s, slug: e.target.value }))
                  }
                  className="border-zinc-800 bg-zinc-900/60"
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="plan-desc">Description</Label>
              <Input
                id="plan-desc"
                placeholder="For engineering teams..."
                value={planForm.description}
                onChange={(e) =>
                  setPlanForm((s) => ({ ...s, description: e.target.value }))
                }
                className="border-zinc-800 bg-zinc-900/60"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="plan-price">Monthly Price</Label>
                <Input
                  id="plan-price"
                  type="number"
                  min={0}
                  required
                  value={planForm.priceMonthly}
                  onChange={(e) =>
                    setPlanForm((s) => ({
                      ...s,
                      priceMonthly: Number(e.target.value),
                    }))
                  }
                  className="border-zinc-800 bg-zinc-900/60"
                />
              </div>
              <div className="space-y-1">
                <Label>Currency</Label>
                <Select
                  value={planForm.currency}
                  onValueChange={(val) =>
                    setPlanForm((s) => ({ ...s, currency: val as Currency }))
                  }
                >
                  <SelectTrigger className="h-10 w-full border-zinc-800 bg-zinc-900/60">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="border-zinc-800 bg-zinc-950">
                    <SelectItem value="INR">INR (₹)</SelectItem>
                    <SelectItem value="USD">USD ($)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label htmlFor="plan-max-mon">Max Monitors</Label>
                <Input
                  id="plan-max-mon"
                  type="number"
                  min={1}
                  max={500}
                  required
                  value={planForm.maxMonitors}
                  onChange={(e) =>
                    setPlanForm((s) => ({
                      ...s,
                      maxMonitors: Number(e.target.value),
                    }))
                  }
                  className="border-zinc-800 bg-zinc-900/60"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="plan-min-int">Min Interval (m)</Label>
                <Input
                  id="plan-min-int"
                  type="number"
                  min={1}
                  max={60}
                  required
                  value={planForm.minIntervalMinutes}
                  onChange={(e) =>
                    setPlanForm((s) => ({
                      ...s,
                      minIntervalMinutes: Number(e.target.value),
                    }))
                  }
                  className="border-zinc-800 bg-zinc-900/60"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="plan-ret">Retention (d)</Label>
                <Input
                  id="plan-ret"
                  type="number"
                  min={1}
                  max={365}
                  required
                  value={planForm.logRetentionDays}
                  onChange={(e) =>
                    setPlanForm((s) => ({
                      ...s,
                      logRetentionDays: Number(e.target.value),
                    }))
                  }
                  className="border-zinc-800 bg-zinc-900/60"
                />
              </div>
            </div>

            <div className="flex items-center gap-6 pt-1">
              <label className="flex cursor-pointer items-center gap-2">
                <Checkbox
                  checked={planForm.webhookAlertsEnabled}
                  onCheckedChange={(v) =>
                    setPlanForm((s) => ({
                      ...s,
                      webhookAlertsEnabled: Boolean(v),
                    }))
                  }
                />
                <span>Webhook Alerts</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2">
                <Checkbox
                  checked={planForm.isActive}
                  onCheckedChange={(v) =>
                    setPlanForm((s) => ({ ...s, isActive: Boolean(v) }))
                  }
                />
                <span>Active</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-3">
              <Button
                type="button"
                variant="outline"
                disabled={creatingPlan}
                onClick={() => setAddPlanOpen(false)}
                className="border-zinc-800"
              >
                Cancel
              </Button>
              <Button type="submit" loading={creatingPlan}>
                Save Plan
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminDashboard;
