import React from "react";
import type { PaymentRecord, PaymentStatus } from "@/@types";
import {
  useCreateUpgradeOrder,
  usePaymentHistory,
  usePlans,
  useRecordCancelledPayment,
  useRecordFailedPayment,
  useVerifyPayment,
} from "@/hooks/plan";
import { getPaymentHistoryApi } from "@/api/plan";
import { useAuth } from "@/context/AuthContext";
import { formatDateTime } from "@/lib/date";
import {
  downloadPaymentHistoryPdf,
  downloadPaymentReceiptPdf,
} from "@/lib/pdf";
import Pagination from "@/components/Pagination";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  CheckIcon,
  XIcon,
  SparklesIcon,
  Loader2Icon,
  ShieldCheckIcon,
  DownloadIcon,
  FileTextIcon,
  ReceiptIcon,
  EyeIcon,
} from "lucide-react";
import { toast } from "sonner";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      on: (event: string, cb: (resp: Record<string, unknown>) => void) => void;
      open: () => void;
    };
  }
}

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

const loadRazorpayScript = (): Promise<boolean> =>
  new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

const PAYMENT_BADGE: Record<
  PaymentStatus,
  { label: string; cls: string }
> = {
  success: {
    label: "Success",
    cls: "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",
  },
  failed: {
    label: "Failed",
    cls: "border-rose-500/20 bg-rose-500/10 text-rose-400",
  },
  pending: {
    label: "Pending",
    cls: "border-amber-500/20 bg-amber-500/10 text-amber-400",
  },
  cancelled: {
    label: "Cancelled",
    cls: "border-zinc-700 bg-zinc-800/80 text-zinc-400",
  },
};

const Plans = () => {
  const { user } = useAuth();
  const { data: plans, isLoading } = usePlans();
  const createOrder = useCreateUpgradeOrder();
  const recordFailure = useRecordFailedPayment();
  const recordCancellation = useRecordCancelledPayment();
  const verifyPayment = useVerifyPayment();
  const [activePlanId, setActivePlanId] = React.useState<string | null>(null);

  const [historyPage, setHistoryPage] = React.useState(1);
  const [historyStatus, setHistoryStatus] = React.useState<
    "all" | PaymentStatus
  >("all");
  const [selectedPayment, setSelectedPayment] =
    React.useState<PaymentRecord | null>(null);
  const [isExportingPdf, setIsExportingPdf] = React.useState(false);

  const historyQuery = usePaymentHistory({
    page: historyPage,
    limit: 10,
    status: historyStatus,
  });

  const currentPlan = user?.plan;
  const currentPlanObj = plans?.find((p) => p.id === currentPlan?.id);
  const isCurrentActive =
    Boolean(currentPlanObj) &&
    (!currentPlan?.currentPeriodEnd ||
      new Date(currentPlan.currentPeriodEnd).getTime() > Date.now());

  const getProratedPrice = (targetPrice: number) => {
    if (
      !isCurrentActive ||
      !currentPlanObj ||
      currentPlanObj.priceMonthly <= 0 ||
      targetPrice <= currentPlanObj.priceMonthly
    ) {
      return { creditAmount: 0, payableAmount: targetPrice };
    }

    let unusedRatio = 1;
    if (currentPlan?.currentPeriodEnd) {
      const remainingMs = Math.min(
        THIRTY_DAYS_MS,
        Math.max(
          0,
          new Date(currentPlan.currentPeriodEnd).getTime() - Date.now(),
        ),
      );
      unusedRatio = remainingMs / THIRTY_DAYS_MS;
    }

    const rawCredit = Math.round(currentPlanObj.priceMonthly * unusedRatio);
    const creditAmount = Math.min(rawCredit, Math.max(0, targetPrice - 1));
    const payableAmount = Math.max(1, targetPrice - creditAmount);

    return { creditAmount, payableAmount };
  };

  const handleDownloadHistoryPdf = async () => {
    setIsExportingPdf(true);
    try {
      const fullList = await getPaymentHistoryApi({
        page: 1,
        limit: 50,
        status: historyStatus,
      });
      if (!fullList.payments.length) {
        toast.error("No payment records available to export.");
        return;
      }
      downloadPaymentHistoryPdf(fullList.payments, user, historyStatus);
      toast.success("Payment history PDF downloaded.");
    } catch {
      toast.error("Failed to generate payment history PDF.");
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleUpgrade = async (planId: string) => {
    setActivePlanId(planId);
    try {
      const sdkLoaded = await loadRazorpayScript();
      if (!sdkLoaded || !window.Razorpay) {
        toast.error("Failed to load Razorpay Checkout SDK.");
        return;
      }

      const order = await createOrder.mutateAsync(planId);

      const rzp = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: "UpCheck",
        description: `Upgrade to ${order.plan.name} Plan`,
        order_id: order.orderId,
        prefill: {
          name: user?.name ?? "",
          email: user?.email ?? "",
        },
        theme: { color: "#10b981" },
        modal: {
          ondismiss: () => {
            recordCancellation.mutate({
              planId,
              razorpay_order_id: order.orderId,
              reason: "Checkout modal closed by user.",
            });
          },
        },
        handler: (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          verifyPayment.mutate({
            planId,
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
          });
        },
      });

      rzp.on("payment.failed", (resp: Record<string, unknown>) => {
        const errObj = (resp?.error ?? {}) as {
          description?: string;
          reason?: string;
          metadata?: { payment_id?: string };
        };
        const msg =
          errObj.description || errObj.reason || "Payment failed on Razorpay.";
        toast.error(msg);
        recordFailure.mutate({
          planId,
          razorpay_order_id: order.orderId,
          razorpay_payment_id: errObj.metadata?.payment_id,
          reason: msg,
        });
      });

      rzp.open();
    } finally {
      setActivePlanId(null);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-5">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-100">
            Plans &amp; Billing
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Scale your endpoint monitoring limits, check frequency, and webhook
            alerts.
          </p>
        </div>

        {currentPlan && (
          <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 px-3.5 py-2 text-xs text-zinc-300">
            Current Plan:{" "}
            <strong className="text-emerald-400">{currentPlan.name}</strong>
            {currentPlan.currentPeriodEnd && (
              <span className="ml-2 text-zinc-500">
                (Renews {formatDateTime(currentPlan.currentPeriodEnd)})
              </span>
            )}
          </div>
        )}
      </div>

      {isLoading ? (
        <div className="flex h-64 items-center justify-center">
          <Loader2Icon className="size-7 animate-spin text-zinc-500" />
        </div>
      ) : !plans || plans.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-800 bg-zinc-900/25 px-6 py-12 text-center">
          <div className="flex size-11 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-400">
            <SparklesIcon className="size-5" />
          </div>
          <h2 className="mt-3.5 text-base font-semibold text-zinc-100">
            No subscription plans available yet
          </h2>
          <p className="mt-1 max-w-md text-xs leading-relaxed text-zinc-400">
            Plans haven&apos;t been configured or seeded in the database yet. Run the plan seed script or add plans from the Admin panel to display tiers here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {plans?.map((plan) => {
            const isCurrent = currentPlan?.id === plan.id;
            const isFree = plan.priceMonthly <= 0;
            const isLowerThanCurrent =
              isCurrentActive &&
              currentPlanObj !== undefined &&
              plan.priceMonthly < currentPlanObj.priceMonthly;
            const symbol = plan.currency === "INR" ? "₹" : "$";
            const { creditAmount, payableAmount } = getProratedPrice(
              plan.priceMonthly,
            );
            const hasDiscount = creditAmount > 0 && !isCurrent && !isFree;

            return (
              <div
                key={plan.id}
                className={`flex flex-col justify-between rounded-xl border p-6 transition-colors ${
                  isCurrent
                    ? "border-emerald-500/40 bg-zinc-900/70"
                    : "border-zinc-800/80 bg-zinc-900/30 hover:border-zinc-700"
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold text-zinc-100">
                      {plan.name}
                    </h2>
                    {isCurrent && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-400">
                        <SparklesIcon className="size-3" />
                        Active
                      </span>
                    )}
                  </div>

                  <div>
                    <div className="flex items-baseline gap-2">
                      {hasDiscount && (
                        <span className="text-lg font-semibold text-zinc-500 line-through tabular-nums">
                          {symbol}
                          {plan.priceMonthly}
                        </span>
                      )}
                      <span className="text-3xl font-extrabold tracking-tight text-zinc-100 tabular-nums">
                        {symbol}
                        {hasDiscount ? payableAmount : plan.priceMonthly}
                      </span>
                      <span className="text-xs text-zinc-500">/ month</span>
                    </div>
                    {hasDiscount && (
                      <p className="mt-1 text-[11px] font-medium text-emerald-400">
                        {symbol}
                        {creditAmount} unused {currentPlanObj?.name} credit
                        applied
                      </p>
                    )}
                  </div>

                  {plan.description && (
                    <p className="text-xs leading-relaxed text-zinc-400">
                      {plan.description}
                    </p>
                  )}

                  <ul className="space-y-2.5 border-t border-zinc-800/80 pt-4 text-xs text-zinc-300">
                    <li className="flex items-center gap-2">
                      <CheckIcon className="size-4 text-emerald-400" />
                      Up to <strong>{plan.maxMonitors}</strong> active monitors
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckIcon className="size-4 text-emerald-400" />
                      <span>
                        Minimum{" "}
                        <strong>approx {plan.minIntervalMinutes}m</strong> check
                        interval
                      </span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckIcon className="size-4 text-emerald-400" />
                      <strong>{plan.logRetentionDays} days</strong> ping log
                      retention
                    </li>
                    <li className="flex items-center gap-2">
                      {plan.webhookAlertsEnabled ? (
                        <CheckIcon className="size-4 text-emerald-400" />
                      ) : (
                        <XIcon className="size-4 text-zinc-500" />
                      )}
                      <span
                        className={
                          plan.webhookAlertsEnabled
                            ? "text-zinc-300"
                            : "text-zinc-500"
                        }
                      >
                        Webhook alerts (Slack / Discord)
                      </span>
                    </li>
                  </ul>
                </div>

                <div className="mt-6">
                  {isCurrent ? (
                    <Button disabled variant="secondary" className="w-full">
                      Current Plan
                    </Button>
                  ) : isLowerThanCurrent && currentPlanObj ? (
                    <Button
                      disabled
                      variant="outline"
                      className="w-full border-zinc-800"
                    >
                      Included in {currentPlanObj.name}
                    </Button>
                  ) : isFree ? (
                    <Button
                      disabled
                      variant="outline"
                      className="w-full border-zinc-800"
                    >
                      Included Free
                    </Button>
                  ) : (
                    <Button
                      className="w-full"
                      loading={activePlanId === plan.id}
                      onClick={() => handleUpgrade(plan.id)}
                    >
                      Upgrade to {plan.name}
                      {hasDiscount ? ` (${symbol}${payableAmount})` : ""}
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="flex items-center gap-2 rounded-xl border border-zinc-800/80 bg-zinc-900/30 p-4 text-xs text-zinc-400">
        <ShieldCheckIcon className="size-4 shrink-0 text-emerald-400" />
        <span>
          Payments are securely processed via Razorpay. Upgrading deducts the
          unused value of your current plan and starts a fresh 30-day billing
          cycle (remaining days do not stack). Check intervals are approx (~5s
          scheduler tick).
        </span>
      </div>

      <section className="space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-zinc-100">
              Payment History
            </h2>
            <p className="text-xs text-zinc-400">
              Click any payment row to view details or download its receipt PDF.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap gap-1.5">
              {(
                ["all", "success", "failed", "cancelled", "pending"] as const
              ).map((st) => (
                <Button
                  key={st}
                  size="sm"
                  variant={historyStatus === st ? "default" : "outline"}
                  onClick={() => {
                    setHistoryStatus(st);
                    setHistoryPage(1);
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
              loading={isExportingPdf}
              onClick={handleDownloadHistoryPdf}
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
                <TableHead className="pl-4 text-xs text-zinc-400">
                  Plan
                </TableHead>
                <TableHead className="text-xs text-zinc-400">Amount</TableHead>
                <TableHead className="text-xs text-zinc-400">Status</TableHead>
                <TableHead className="text-xs text-zinc-400">
                  Order / Payment ID
                </TableHead>
                <TableHead className="text-right text-xs text-zinc-400">
                  Date
                </TableHead>
                <TableHead className="pr-4 text-right text-xs text-zinc-400">
                  Receipt
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {historyQuery.isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-32 text-center">
                    <Loader2Icon className="mx-auto size-5 animate-spin text-zinc-500" />
                  </TableCell>
                </TableRow>
              ) : (historyQuery.data?.payments.length ?? 0) === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="h-32 text-center text-xs text-zinc-500"
                  >
                    No payment records found.
                  </TableCell>
                </TableRow>
              ) : (
                historyQuery.data?.payments.map((item) => {
                  const badge = PAYMENT_BADGE[item.status] ?? PAYMENT_BADGE.pending;
                  const symbol = item.currency === "INR" ? "₹" : "$";
                  return (
                    <TableRow
                      key={item.id}
                      onClick={() => setSelectedPayment(item)}
                      className="cursor-pointer border-zinc-800/60 transition-colors hover:bg-zinc-900/70"
                    >
                      <TableCell className="pl-4 font-medium text-zinc-100">
                        {item.planName}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-zinc-200 tabular-nums">
                        <div>
                          {symbol}
                          {item.amount}
                        </div>
                        {item.creditAmount > 0 && (
                          <div className="text-[10px] text-emerald-400/90">
                            -{symbol}
                            {item.creditAmount} credit
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                        {item.failureReason && item.status !== "success" && (
                          <p className="mt-1 max-w-xs truncate text-[11px] text-zinc-400">
                            {item.failureReason}
                          </p>
                        )}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-zinc-400">
                        <div>{item.razorpayOrderId}</div>
                        {item.razorpayPaymentId && (
                          <div className="text-[11px] text-zinc-500">
                            {item.razorpayPaymentId}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="text-right text-xs text-zinc-400">
                        {formatDateTime(item.createdAt)}
                      </TableCell>
                      <TableCell
                        className="pr-4 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center justify-end gap-1">
                          <Button
                            type="button"
                            size="icon-xs"
                            variant="ghost"
                            title="View Payment Details"
                            onClick={() => setSelectedPayment(item)}
                            className="text-zinc-400 hover:text-zinc-100"
                          >
                            <EyeIcon className="size-3.5" />
                          </Button>
                          <Button
                            type="button"
                            size="icon-xs"
                            variant="ghost"
                            title="Download Receipt PDF"
                            onClick={() => {
                              downloadPaymentReceiptPdf(item, user);
                              toast.success("Receipt PDF downloaded.");
                            }}
                            className="text-zinc-400 hover:text-emerald-400"
                          >
                            <DownloadIcon className="size-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        <Pagination
          page={historyPage}
          totalPages={historyQuery.data?.pagination.totalPages ?? 1}
          onPageChange={setHistoryPage}
        />
      </section>

      <Dialog
        open={Boolean(selectedPayment)}
        onOpenChange={(open) => !open && setSelectedPayment(null)}
      >
        <DialogContent className="border-zinc-800 bg-zinc-950 sm:max-w-md">
          {selectedPayment && (() => {
            const badge =
              PAYMENT_BADGE[selectedPayment.status] ?? PAYMENT_BADGE.pending;
            const symbol = selectedPayment.currency === "INR" ? "₹" : "$";
            const basePrice =
              selectedPayment.planPriceMonthly ||
              selectedPayment.amount + selectedPayment.creditAmount;

            return (
              <>
                <DialogHeader>
                  <div className="flex items-center gap-2">
                    <div className="flex size-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
                      <ReceiptIcon className="size-4" />
                    </div>
                    <div>
                      <DialogTitle>Payment Details</DialogTitle>
                      <DialogDescription className="text-xs">
                        Receipt #{selectedPayment.id.toUpperCase()} ·{" "}
                        {formatDateTime(selectedPayment.createdAt)}
                      </DialogDescription>
                    </div>
                  </div>
                </DialogHeader>

                <div className="space-y-3 rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-4 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-zinc-400">Status</span>
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${badge.cls}`}
                    >
                      {badge.label}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-zinc-400">Subscription Plan</span>
                    <span className="font-semibold text-zinc-100">
                      {selectedPayment.planName} (30 Days)
                    </span>
                  </div>

                  <div className="border-t border-zinc-800/80 pt-2.5 space-y-2">
                    <div className="flex items-center justify-between text-zinc-400">
                      <span>Plan Base Price</span>
                      <span className="font-mono tabular-nums">
                        {symbol}
                        {basePrice}
                      </span>
                    </div>

                    {selectedPayment.creditAmount > 0 && (
                      <div className="flex items-center justify-between text-emerald-400">
                        <span>Unused Plan Credit</span>
                        <span className="font-mono tabular-nums">
                          -{symbol}
                          {selectedPayment.creditAmount}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center justify-between border-t border-zinc-800/80 pt-2 text-sm font-bold text-zinc-100">
                      <span>Total Amount</span>
                      <span className="font-mono text-emerald-400 tabular-nums">
                        {symbol}
                        {selectedPayment.amount}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1.5 border-t border-zinc-800/80 pt-2.5 font-mono text-[11px]">
                    <div className="flex justify-between gap-2">
                      <span className="text-zinc-500">Order ID</span>
                      <span className="truncate text-zinc-300">
                        {selectedPayment.razorpayOrderId}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-zinc-500">Payment ID</span>
                      <span className="truncate text-zinc-300">
                        {selectedPayment.razorpayPaymentId ?? "—"}
                      </span>
                    </div>
                  </div>

                  {selectedPayment.failureReason &&
                    selectedPayment.status !== "success" && (
                      <div className="rounded-lg border border-zinc-800 bg-zinc-950/70 p-2.5 text-[11px] text-zinc-300">
                        <span className="font-medium text-zinc-400">Note: </span>
                        {selectedPayment.failureReason}
                      </div>
                    )}
                </div>

                <DialogFooter className="border-zinc-800 bg-zinc-900/50">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setSelectedPayment(null)}
                    className="border-zinc-800"
                  >
                    Close
                  </Button>
                  <Button
                    type="button"
                    onClick={() => {
                      downloadPaymentReceiptPdf(selectedPayment, user);
                      toast.success("Receipt PDF downloaded.");
                    }}
                  >
                    <DownloadIcon className="size-4" />
                    Download Receipt (PDF)
                  </Button>
                </DialogFooter>
              </>
            );
          })()}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Plans;
