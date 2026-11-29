export type HttpMethod = "GET" | "POST" | "HEAD";
export type MonitorStatus = "pending" | "up" | "down" | "paused";
export type Currency = "INR" | "USD";
export type SubscriptionStatus = "active" | "cancelled" | "expired" | "past_due";
export type PaymentStatus = "pending" | "success" | "failed" | "cancelled";

export type ActiveUserPlan = {
  id: string;
  name: string;
  slug: string;
  maxMonitors: number;
  minIntervalMinutes: number;
  logRetentionDays: number;
  webhookAlertsEnabled: boolean;
  status: SubscriptionStatus;
  currentPeriodEnd: string | null;
};

export type User = {
  id: string;
  firstName: string;
  lastName: string | null;
  name: string;
  avatar: string | null;
  email: string;
  isEmailVerified: boolean;
  createdAt: string;
  updatedAt: string;
  plan: ActiveUserPlan | null;
};

export type Plan = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  priceMonthly: number;
  currency: Currency;
  maxMonitors: number;
  minIntervalMinutes: number;
  logRetentionDays: number;
  webhookAlertsEnabled: boolean;
};

export type PaymentRecord = {
  id: string;
  planId: string;
  planName: string;
  planPriceMonthly: number;
  razorpayOrderId: string;
  razorpayPaymentId: string | null;
  amount: number;
  creditAmount: number;
  currency: Currency;
  status: PaymentStatus;
  failureReason: string | null;
  createdAt: string;
};

export type Monitor = {
  id: string;
  userId: string;
  name: string;
  url: string;
  method: HttpMethod;
  intervalMinutes: number;
  timeoutSeconds: number;
  status: MonitorStatus;
  isActive: boolean;
  consecutiveFailures: number;
  failureThreshold: number;
  alertEmail: string;
  webhookUrl: string | null;
  lastCheckedAt: string | null;
  nextCheckAt: string;
  createdAt: string;
  updatedAt: string;
};

export type PingLog = {
  id: number;
  monitorId: string;
  isUp: boolean;
  statusCode: number | null;
  responseTimeMs: number | null;
  errorMessage: string | null;
  checkedAt: string;
};

export type Incident = {
  id: string;
  monitorId: string;
  startedAt: string;
  resolvedAt: string | null;
  cause: string;
  isAlertSent: boolean;
  durationSeconds?: number;
};

export type PaginationMeta = {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
};

export type MonitorDetailsResponse = {
  monitor: Monitor;
  stats: {
    uptimePercentage24h: number | null;
    avgResponseTimeMs24h: number | null;
    totalPings24h: number;
  };
  recentLogs: PingLog[];
  recentIncidents: Incident[];
};

export type PublicMonitorResponse = {
  monitor: {
    id: string;
    name: string;
    status: MonitorStatus;
    isActive: boolean;
    intervalMinutes: number;
    lastCheckedAt: string | null;
    createdAt: string;
  };
  stats: {
    uptimePercentage24h: number | null;
    avgResponseTimeMs24h: number | null;
  };
  recentChecks: Array<{
    isUp: boolean;
    statusCode: number | null;
    responseTimeMs: number | null;
    checkedAt: string;
  }>;
  recentIncidents: Array<{
    id: string;
    startedAt: string;
    resolvedAt: string | null;
    cause: string;
    durationSeconds: number;
  }>;
};

export type SecurityOverview = {
  providers: {
    hasGoogle: boolean;
    hasCredentials: boolean;
    accounts: Array<{
      id: string;
      provider: "credentials" | "google";
      providerId: string;
      createdAt: string;
    }>;
  };
  sessions: Array<{
    id: string;
    userAgent: string | null;
    ipAddress: string | null;
    createdAt: string;
    expiresAt: string;
    isCurrent: boolean;
  }>;
};

export type AdminUserProfile = {
  id: string;
  name: string;
  email: string;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
};

export type AdminOverviewResponse = {
  users: {
    total: number;
    verified: number;
  };
  monitors: {
    total: number;
    up: number;
    down: number;
    paused: number;
    pending: number;
  };
  plans: {
    total: number;
    active: number;
  };
  revenue: {
    successfulPayments: number;
    totalInr: number;
    totalUsd: number;
  };
  recentPayments: Array<{
    id: string;
    planName: string;
    userName: string;
    amount: number;
    currency: Currency;
    status: PaymentStatus;
    createdAt: string;
  }>;
  recentIncidents: Array<{
    id: string;
    monitorName: string;
    ownerName: string;
    cause: string;
    startedAt: string;
    resolvedAt: string | null;
  }>;
};

export type AdminManagedUser = {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  isEmailVerified: boolean;
  createdAt: string;
  planName: string;
  planSlug: string;
  monitorCount: number;
};

export type AdminMonitorSummary = {
  id: string;
  name: string;
  method: HttpMethod;
  intervalMinutes: number;
  timeoutSeconds: number;
  failureThreshold: number;
  status: MonitorStatus;
  isActive: boolean;
  lastCheckedAt: string | null;
  createdAt: string;
  ownerId: string;
  ownerName: string;
};

export type AdminPlanItem = Plan & {
  isActive: boolean;
};

export type AdminPaymentItem = {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  planName: string;
  razorpayOrderId: string;
  amount: number;
  creditAmount: number;
  currency: Currency;
  status: PaymentStatus;
  failureReason: string | null;
  createdAt: string;
};
