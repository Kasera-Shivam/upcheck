import { and, asc, count, desc, eq, ilike, or, sql } from "drizzle-orm";
import createHttpError from "http-errors";
import db from "../../db";
import {
  admins,
  incidents,
  monitors,
  paymentHistory,
  plans,
  sessions,
  userPlans,
  users,
} from "../../db/schema";
import constant from "../../config/constant";
import { createTokenPair, verifyPassword } from "../../utils/crypto";
import { getPaginationMeta, getPaginationVar } from "../../utils/pagination";
import { isUniqueViolation } from "../../utils/pg-error";
import type { Context } from "../../@types";
import type {
  AdminLoginSchema,
  AdminMonitorsQuerySchema,
  AdminPaymentsQuerySchema,
  AdminUsersQuerySchema,
  CreatePlanSchema,
  TogglePlanSchema,
} from "./admin.schema";
import type { NanoId } from "../../schemas/common.schema";

const loginAdmin = async (
  { email, password }: AdminLoginSchema,
  context?: Context,
) => {
  const [admin] = await db
    .select()
    .from(admins)
    .where(eq(admins.email, email))
    .limit(1);
  if (!admin || !admin.isActive)
    throw new createHttpError.Unauthorized("Invalid admin credentials.");
  const validPassword = await verifyPassword(password, admin.passwordHash);
  if (!validPassword)
    throw new createHttpError.Unauthorized("Invalid admin credentials.");
  const { token, tokenHash, expiresAt } = createTokenPair(
    constant.ADMIN_SESSION_MAX_AGE_MS,
  );
  const now = new Date();
  await db.transaction(async (tx) => {
    await tx.insert(sessions).values({
      token: tokenHash,
      actorType: "admin",
      adminId: admin.id,
      userId: null,
      userAgent: context?.userAgent,
      ipAddress: context?.ipAddress,
      expiresAt,
    });
    await tx
      .update(admins)
      .set({ lastLoginAt: now, updatedAt: now })
      .where(eq(admins.id, admin.id));
  });
  const { passwordHash: _removed, ...safeAdmin } = admin;
  return {
    admin: { ...safeAdmin, lastLoginAt: now },
    sessionToken: token,
    expiresAt,
  };
};

const logoutAdmin = async (sessionId?: NanoId) => {
  if (sessionId)
    await db
      .delete(sessions)
      .where(and(eq(sessions.id, sessionId), eq(sessions.actorType, "admin")));
  return "Admin logged out successfully.";
};

const getOverview = async () => {
  const [
    [userStats],
    [monitorStats],
    [planStats],
    [revenueStats],
    recentPayments,
    recentIncidents,
  ] = await Promise.all([
    db
      .select({
        totalUsers: count(),
        verifiedUsers: count(
          sql`CASE WHEN ${users.isEmailVerified} = true THEN 1 END`,
        ),
      })
      .from(users),
    db
      .select({
        totalMonitors: count(),
        upMonitors: count(sql`CASE WHEN ${monitors.status} = 'up' THEN 1 END`),
        downMonitors: count(
          sql`CASE WHEN ${monitors.status} = 'down' THEN 1 END`,
        ),
        pausedMonitors: count(
          sql`CASE WHEN ${monitors.status} = 'paused' THEN 1 END`,
        ),
        pendingMonitors: count(
          sql`CASE WHEN ${monitors.status} = 'pending' THEN 1 END`,
        ),
      })
      .from(monitors),
    db
      .select({
        totalPlans: count(),
        activePlans: count(sql`CASE WHEN ${plans.isActive} = true THEN 1 END`),
      })
      .from(plans),
    db
      .select({
        successfulPaymentsCount: count(
          sql`CASE WHEN ${paymentHistory.status} = 'success' THEN 1 END`,
        ),
        totalRevenueInr: sql<number>`COALESCE(SUM(CASE WHEN ${paymentHistory.status} = 'success' AND ${paymentHistory.currency} = 'INR' THEN ${paymentHistory.amount} ELSE 0 END), 0)::int`,
        totalRevenueUsd: sql<number>`COALESCE(SUM(CASE WHEN ${paymentHistory.status} = 'success' AND ${paymentHistory.currency} = 'USD' THEN ${paymentHistory.amount} ELSE 0 END), 0)::int`,
      })
      .from(paymentHistory),
    db
      .select({
        id: paymentHistory.id,
        planName: plans.name,
        userName: users.name,
        amount: paymentHistory.amount,
        currency: paymentHistory.currency,
        status: paymentHistory.status,
        createdAt: paymentHistory.createdAt,
      })
      .from(paymentHistory)
      .innerJoin(users, eq(paymentHistory.userId, users.id))
      .innerJoin(plans, eq(paymentHistory.planId, plans.id))
      .orderBy(desc(paymentHistory.createdAt))
      .limit(6),
    db
      .select({
        id: incidents.id,
        monitorName: monitors.name,
        ownerName: users.name,
        cause: incidents.cause,
        startedAt: incidents.startedAt,
        resolvedAt: incidents.resolvedAt,
      })
      .from(incidents)
      .innerJoin(monitors, eq(incidents.monitorId, monitors.id))
      .innerJoin(users, eq(monitors.userId, users.id))
      .orderBy(desc(incidents.startedAt))
      .limit(6),
  ]);
  return {
    users: {
      total: userStats?.totalUsers ?? 0,
      verified: userStats?.verifiedUsers ?? 0,
    },
    monitors: {
      total: monitorStats?.totalMonitors ?? 0,
      up: monitorStats?.upMonitors ?? 0,
      down: monitorStats?.downMonitors ?? 0,
      paused: monitorStats?.pausedMonitors ?? 0,
      pending: monitorStats?.pendingMonitors ?? 0,
    },
    plans: {
      total: planStats?.totalPlans ?? 0,
      active: planStats?.activePlans ?? 0,
    },
    revenue: {
      successfulPayments: revenueStats?.successfulPaymentsCount ?? 0,
      totalInr: revenueStats?.totalRevenueInr ?? 0,
      totalUsd: revenueStats?.totalRevenueUsd ?? 0,
    },
    recentPayments,
    recentIncidents,
  };
};

const listUsers = async (query: AdminUsersQuerySchema) => {
  const paginationVars = getPaginationVar({
    page: query.page,
    limit: query.limit,
  });
  const { limit, skip } = paginationVars;
  const whereClause = query.search
    ? or(
        ilike(users.name, `%${query.search.replace(/[%_\\]/g, "\\$&")}%`),
        ilike(users.email, `%${query.search.replace(/[%_\\]/g, "\\$&")}%`),
      )
    : undefined;
  const [rows, { pagination }] = await Promise.all([
    db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        avatar: users.avatar,
        isEmailVerified: users.isEmailVerified,
        createdAt: users.createdAt,
        planName: sql<string>`COALESCE(${plans.name}, 'Free')`,
        planSlug: sql<string>`COALESCE(${plans.slug}, 'free')`,
        monitorCount: sql<number>`COUNT(${monitors.id})::int`,
      })
      .from(users)
      .leftJoin(
        userPlans,
        and(eq(userPlans.userId, users.id), eq(userPlans.status, "active")),
      )
      .leftJoin(plans, eq(userPlans.planId, plans.id))
      .leftJoin(monitors, eq(monitors.userId, users.id))
      .where(whereClause)
      .groupBy(
        users.id,
        users.name,
        users.email,
        users.avatar,
        users.isEmailVerified,
        users.createdAt,
        plans.name,
        plans.slug,
      )
      .orderBy(desc(users.createdAt))
      .limit(limit)
      .offset(skip),
    getPaginationMeta({ table: users, where: whereClause, paginationVars }),
  ]);
  return { users: rows, pagination };
};

const listMonitorsSafe = async (query: AdminMonitorsQuerySchema) => {
  const { page, limit, skip } = getPaginationVar({
    page: query.page,
    limit: query.limit,
  });
  const conditions = [];
  if (query.status) conditions.push(eq(monitors.status, query.status));
  if (query.search) {
    const esc = query.search.replace(/[%_\\]/g, "\\$&");
    conditions.push(
      or(ilike(monitors.name, `%${esc}%`), ilike(users.name, `%${esc}%`))!,
    );
  }
  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  const [rows, totalRows] = await Promise.all([
    db
      .select({
        id: monitors.id,
        name: monitors.name,
        method: monitors.method,
        intervalMinutes: monitors.intervalMinutes,
        timeoutSeconds: monitors.timeoutSeconds,
        failureThreshold: monitors.failureThreshold,
        status: monitors.status,
        isActive: monitors.isActive,
        lastCheckedAt: monitors.lastCheckedAt,
        createdAt: monitors.createdAt,
        ownerId: users.id,
        ownerName: users.name,
      })
      .from(monitors)
      .innerJoin(users, eq(monitors.userId, users.id))
      .where(whereClause)
      .orderBy(desc(monitors.createdAt))
      .limit(limit)
      .offset(skip),
    db
      .select({ value: count() })
      .from(monitors)
      .innerJoin(users, eq(monitors.userId, users.id))
      .where(whereClause),
  ]);
  const totalItems = totalRows[0]?.value ?? 0;
  const totalPages = Math.ceil(totalItems / limit);
  return {
    monitors: rows,
    pagination: {
      page,
      limit,
      totalItems,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  };
};

const listPlans = async () =>
  await db
    .select()
    .from(plans)
    .orderBy(asc(plans.priceMonthly), asc(plans.createdAt));

const createPlan = async (input: CreatePlanSchema) => {
  try {
    const [created] = await db
      .insert(plans)
      .values({
        name: input.name,
        slug: input.slug,
        description: input.description || null,
        priceMonthly: input.priceMonthly,
        currency: input.currency,
        maxMonitors: input.maxMonitors,
        minIntervalMinutes: input.minIntervalMinutes,
        logRetentionDays: input.logRetentionDays,
        webhookAlertsEnabled: input.webhookAlertsEnabled,
        isActive: input.isActive,
      })
      .returning();
    return created;
  } catch (err) {
    if (isUniqueViolation(err)) {
      throw new createHttpError.Conflict(
        "A plan with this slug already exists.",
      );
    }
    throw err;
  }
};

const updatePlan = async (planId: NanoId, input: TogglePlanSchema) => {
  const [existing] = await db
    .select()
    .from(plans)
    .where(eq(plans.id, planId))
    .limit(1);
  if (!existing) throw new createHttpError.NotFound("Plan not found.");
  if (existing.slug === "free" && input.isActive === false)
    throw new createHttpError.BadRequest("Free plan cannot be disabled.");
  const nextActive =
    existing.slug === "free"
      ? true
      : input.isActive !== undefined
        ? input.isActive
        : existing.isActive;
  const [updated] = await db
    .update(plans)
    .set({
      isActive: nextActive,
      ...(input.priceMonthly !== undefined && {
        priceMonthly: input.priceMonthly,
      }),
      ...(input.maxMonitors !== undefined && {
        maxMonitors: input.maxMonitors,
      }),
      ...(input.minIntervalMinutes !== undefined && {
        minIntervalMinutes: input.minIntervalMinutes,
      }),
      ...(input.logRetentionDays !== undefined && {
        logRetentionDays: input.logRetentionDays,
      }),
      ...(input.webhookAlertsEnabled !== undefined && {
        webhookAlertsEnabled: input.webhookAlertsEnabled,
      }),
      updatedAt: new Date(),
    })
    .where(eq(plans.id, planId))
    .returning();
  return updated;
};

const listPayments = async (query: AdminPaymentsQuerySchema) => {
  const paginationVars = getPaginationVar({
    page: query.page,
    limit: query.limit,
  });
  const { limit, skip } = paginationVars;
  const whereClause =
    query.status !== "all"
      ? eq(paymentHistory.status, query.status)
      : undefined;
  const [rows, { pagination }] = await Promise.all([
    db
      .select({
        id: paymentHistory.id,
        userId: paymentHistory.userId,
        userName: users.name,
        userEmail: users.email,
        planName: plans.name,
        razorpayOrderId: paymentHistory.razorpayOrderId,
        amount: paymentHistory.amount,
        creditAmount: paymentHistory.creditAmount,
        currency: paymentHistory.currency,
        status: paymentHistory.status,
        failureReason: paymentHistory.failureReason,
        createdAt: paymentHistory.createdAt,
      })
      .from(paymentHistory)
      .innerJoin(users, eq(paymentHistory.userId, users.id))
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
  loginAdmin,
  logoutAdmin,
  getOverview,
  listUsers,
  listMonitorsSafe,
  listPlans,
  createPlan,
  updatePlan,
  listPayments,
};
