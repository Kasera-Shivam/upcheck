import env from "../../config/env";
import { razorpay } from "../../config/razorpay";
import type { UserWithPlan } from "../../@types";
import type {
  CreateOrderSchema,
  PaymentHistoryQuerySchema,
  RecordCancelledPaymentSchema,
  RecordFailedPaymentSchema,
  VerifyPaymentSchema,
} from "./plan.schema";
import crypto from "node:crypto";
import createHttpError from "http-errors";
import { and, asc, desc, eq } from "drizzle-orm";
import db from "../../db";
import { paymentHistory, plans, userPlans } from "../../db/schema";
import { planFieldsSelect } from "../../helpers/user.helper";
import { getPaginationMeta, getPaginationVar } from "../../utils/pagination";
import { isUniqueViolation } from "../../utils/pg-error";
import type { NanoId } from "../../schemas/common.schema";

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

type ActiveSubWithPlan = {
  subscription: typeof userPlans.$inferSelect;
  plan: typeof plans.$inferSelect;
};

const calculateUpgradePricing = (
  currentSub: ActiveSubWithPlan | undefined,
  targetPlan: typeof plans.$inferSelect,
  now: Date,
) => {
  let creditAmount = 0;
  if (currentSub && currentSub.plan.priceMonthly > 0) {
    const periodEnd = currentSub.subscription.currentPeriodEnd;
    const isStillValid = !periodEnd || periodEnd.getTime() > now.getTime();
    if (isStillValid) {
      if (currentSub.plan.id === targetPlan.id)
        throw new createHttpError.BadRequest(
          `You are already on the ${targetPlan.name} plan.`,
        );
      if (targetPlan.priceMonthly < currentSub.plan.priceMonthly)
        throw new createHttpError.BadRequest(
          `Cannot downgrade from ${currentSub.plan.name} to ${targetPlan.name} while your current plan is active.`,
        );
      if (periodEnd) {
        const remainingMs = Math.min(
          THIRTY_DAYS_MS,
          Math.max(0, periodEnd.getTime() - now.getTime()),
        );
        const unusedRatio = remainingMs / THIRTY_DAYS_MS;
        const rawCredit = Math.round(
          currentSub.plan.priceMonthly * unusedRatio,
        );
        creditAmount = Math.min(
          rawCredit,
          Math.max(0, targetPlan.priceMonthly - 1),
        );
      }
    }
  }
  const payableAmount = Math.max(1, targetPlan.priceMonthly - creditAmount);
  return {
    basePrice: targetPlan.priceMonthly,
    creditAmount,
    payableAmount,
  };
};

const getAvailablePlans = async () =>
  await db
    .select({
      ...planFieldsSelect,
      description: plans.description,
      priceMonthly: plans.priceMonthly,
      currency: plans.currency,
    })
    .from(plans)
    .where(eq(plans.isActive, true))
    .orderBy(asc(plans.priceMonthly));

const createUpgradeOrder = async (
  user: UserWithPlan,
  { planId }: CreateOrderSchema,
) => {
  const [targetPlan] = await db
    .select()
    .from(plans)
    .where(and(eq(plans.id, planId), eq(plans.isActive, true)))
    .limit(1);
  if (!targetPlan)
    throw new createHttpError.NotFound("Selected plan does not exist.");
  if (targetPlan.priceMonthly <= 0)
    throw new createHttpError.BadRequest(
      "Free plan does not require payment checkout.",
    );
  const [currentSub] = await db
    .select({
      subscription: userPlans,
      plan: plans,
    })
    .from(userPlans)
    .innerJoin(plans, eq(userPlans.planId, plans.id))
    .where(and(eq(userPlans.userId, user.id), eq(userPlans.status, "active")))
    .limit(1);
  const now = new Date();
  const pricing = calculateUpgradePricing(currentSub, targetPlan, now);
  const amountInSubunits = pricing.payableAmount * 100;
  const order = await razorpay.orders.create({
    amount: amountInSubunits,
    currency: targetPlan.currency,
    receipt: `up_${user.id}_${Date.now()}`,
    notes: {
      userId: user.id,
      planId: targetPlan.id,
      planSlug: targetPlan.slug,
      payableAmount: String(pricing.payableAmount),
      creditAmount: String(pricing.creditAmount),
    },
  });
  await db
    .insert(paymentHistory)
    .values({
      userId: user.id,
      planId: targetPlan.id,
      razorpayOrderId: order.id,
      amount: pricing.payableAmount,
      creditAmount: pricing.creditAmount,
      currency: targetPlan.currency,
      status: "pending",
    })
    .onConflictDoNothing();
  return {
    orderId: order.id,
    amount: order.amount,
    currency: order.currency,
    keyId: env.RAZORPAY_KEY_ID,
    pricing,
    plan: {
      id: targetPlan.id,
      name: targetPlan.name,
      priceMonthly: targetPlan.priceMonthly,
      currency: targetPlan.currency,
    },
  };
};

const recordFailedPayment = async (
  userId: NanoId,
  input: RecordFailedPaymentSchema,
) => {
  const [updated] = await db
    .update(paymentHistory)
    .set({
      status: "failed",
      razorpayPaymentId: input.razorpay_payment_id ?? null,
      failureReason: input.reason ?? "Payment failed.",
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(paymentHistory.userId, userId),
        eq(paymentHistory.planId, input.planId),
        eq(paymentHistory.razorpayOrderId, input.razorpay_order_id),
        eq(paymentHistory.status, "pending"),
      ),
    )
    .returning();
  return updated ?? null;
};

const recordCancelledPayment = async (
  userId: NanoId,
  input: RecordCancelledPaymentSchema,
) => {
  const [updated] = await db
    .update(paymentHistory)
    .set({
      status: "cancelled",
      failureReason: input.reason ?? "Checkout cancelled by user.",
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(paymentHistory.userId, userId),
        eq(paymentHistory.planId, input.planId),
        eq(paymentHistory.razorpayOrderId, input.razorpay_order_id),
        eq(paymentHistory.status, "pending"),
      ),
    )
    .returning();
  return updated ?? null;
};

const verifyAndActivatePlan = async (
  userId: NanoId,
  input: VerifyPaymentSchema,
) => {
  const { planId, razorpay_order_id, razorpay_payment_id, razorpay_signature } =
    input;
  const expectedSignature = crypto
    .createHmac("sha256", env.RAZORPAY_KEY_SECRET)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest("hex");
  const expectedBuffer = Buffer.from(expectedSignature, "utf-8");
  const receivedBuffer = Buffer.from(razorpay_signature, "utf-8");
  const isSignatureValid =
    expectedBuffer.length === receivedBuffer.length &&
    crypto.timingSafeEqual(expectedBuffer, receivedBuffer);
  if (!isSignatureValid) {
    await db
      .update(paymentHistory)
      .set({
        status: "failed",
        razorpayPaymentId: razorpay_payment_id,
        failureReason: "Invalid payment signature.",
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(paymentHistory.userId, userId),
          eq(paymentHistory.razorpayOrderId, razorpay_order_id),
          eq(paymentHistory.status, "pending"),
        ),
      );
    throw new createHttpError.BadRequest("Invalid payment signature.");
  }
  const [existingPayment] = await db
    .select()
    .from(userPlans)
    .where(
      and(
        eq(userPlans.externalPaymentId, razorpay_payment_id),
        eq(userPlans.userId, userId),
      ),
    )
    .limit(1);
  if (existingPayment) return existingPayment;
  const [targetPlan] = await db
    .select()
    .from(plans)
    .where(and(eq(plans.id, planId), eq(plans.isActive, true)))
    .limit(1);
  if (!targetPlan) throw new createHttpError.NotFound("Plan not found.");
  const order = await razorpay.orders.fetch(razorpay_order_id);
  const orderNotes = (order.notes ?? {}) as Record<string, string>;
  if (orderNotes.userId !== userId || orderNotes.planId !== planId)
    throw new createHttpError.Forbidden(
      "Payment order does not match this user or selected plan.",
    );
  if (order.status !== "paid")
    throw new createHttpError.BadRequest(
      "Payment is not completed for this order.",
    );
  try {
    return await db.transaction(async (tx) => {
      const [currentSub] = await tx
        .select({
          subscription: userPlans,
          plan: plans,
        })
        .from(userPlans)
        .innerJoin(plans, eq(userPlans.planId, plans.id))
        .where(
          and(eq(userPlans.userId, userId), eq(userPlans.status, "active")),
        )
        .for("update")
        .limit(1);
      const now = new Date();
      const pricing = calculateUpgradePricing(currentSub, targetPlan, now);
      const expectedAmount = pricing.payableAmount * 100;
      if (
        order.amount !== expectedAmount ||
        order.currency !== targetPlan.currency
      )
        throw new createHttpError.BadRequest(
          "Payment amount or currency mismatch.",
        );
      if (currentSub)
        await tx
          .update(userPlans)
          .set({ status: "expired" })
          .where(eq(userPlans.id, currentSub.subscription.id));
      const newPeriodEnd = new Date(now.getTime() + THIRTY_DAYS_MS);
      const [created] = await tx
        .insert(userPlans)
        .values({
          userId,
          planId: targetPlan.id,
          status: "active",
          externalPaymentId: razorpay_payment_id,
          currentPeriodStart: now,
          currentPeriodEnd: newPeriodEnd,
        })
        .returning();
      await tx
        .update(paymentHistory)
        .set({
          status: "success",
          amount: pricing.payableAmount,
          creditAmount: pricing.creditAmount,
          razorpayPaymentId: razorpay_payment_id,
          failureReason: null,
          updatedAt: now,
        })
        .where(
          and(
            eq(paymentHistory.userId, userId),
            eq(paymentHistory.razorpayOrderId, razorpay_order_id),
          ),
        );
      return created;
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      const [duplicatePayment] = await db
        .select()
        .from(userPlans)
        .where(
      and(
        eq(userPlans.externalPaymentId, razorpay_payment_id),
        eq(userPlans.userId, userId),
      ),
    )
        .limit(1);
      if (duplicatePayment) return duplicatePayment;
    }
    throw error;
  }
};

const getPaymentHistory = async (
  userId: NanoId,
  query: PaymentHistoryQuerySchema,
) => {
  const paginationVars = getPaginationVar({
    page: query.page,
    limit: query.limit,
  });
  const { limit, skip } = paginationVars;
  const conditions = [eq(paymentHistory.userId, userId)];
  if (query.status !== "all")
    conditions.push(eq(paymentHistory.status, query.status));
  const whereClause = and(...conditions);
  const [rows, { pagination }] = await Promise.all([
    db
      .select({
        id: paymentHistory.id,
        planId: paymentHistory.planId,
        planName: plans.name,
        planPriceMonthly: plans.priceMonthly,
        razorpayOrderId: paymentHistory.razorpayOrderId,
        razorpayPaymentId: paymentHistory.razorpayPaymentId,
        amount: paymentHistory.amount,
        creditAmount: paymentHistory.creditAmount,
        currency: paymentHistory.currency,
        status: paymentHistory.status,
        failureReason: paymentHistory.failureReason,
        createdAt: paymentHistory.createdAt,
      })
      .from(paymentHistory)
      .innerJoin(plans, eq(paymentHistory.planId, plans.id))
      .where(whereClause)
      .orderBy(desc(paymentHistory.createdAt))
      .limit(limit)
      .offset(skip),
    getPaginationMeta({
      table: paymentHistory,
      where: whereClause,
      paginationVars,
    }),
  ]);
  return { payments: rows, pagination };
};

export default {
  getAvailablePlans,
  createUpgradeOrder,
  recordFailedPayment,
  recordCancelledPayment,
  verifyAndActivatePlan,
  getPaymentHistory,
};
