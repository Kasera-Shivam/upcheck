import cron from "node-cron";
import { and, eq, isNull, lte } from "drizzle-orm";
import db from "../db";
import { incidents, monitors, pingLogs } from "../db/schema";
import { executeHttpPing } from "./ping-executor";
import { sendDownAlert, sendRecoveryAlert } from "../services/alert.service";
import {
  ALERT_QUEUE_NAME,
  PING_QUEUE_NAME,
  createBullWorker,
  getAlertQueue,
  getPingQueue,
  isRedisReady,
  type AlertJobPayload,
} from "../queues/upcheck.queue";

type MonitorRow = typeof monitors.$inferSelect;

const BATCH_SIZE = 50;
const CONCURRENCY_LIMIT = 10;

let isWorkerRunning = false;
let bullSchedulerReady = false;

const sendAlertDirectly = async (payload: AlertJobPayload): Promise<void> => {
  const [monitor] = await db
    .select()
    .from(monitors)
    .where(eq(monitors.id, payload.monitorId))
    .limit(1);
  if (!monitor) return;

  const [incident] = await db
    .select()
    .from(incidents)
    .where(eq(incidents.id, payload.incidentId))
    .limit(1);
  if (!incident) return;

  if (payload.type === "down") {
    await sendDownAlert(monitor, incident);
  } else {
    await sendRecoveryAlert(monitor, incident, payload.downtimeSeconds);
  }
};

const dispatchAlert = async (payload: AlertJobPayload): Promise<void> => {
  const alertQueue = getAlertQueue();
  if (alertQueue && isRedisReady()) {
    try {
      await alertQueue.add(
        payload.type === "down" ? "send-down-alert" : "send-recovery-alert",
        payload,
      );
      return;
    } catch {
    }
  }

  await sendAlertDirectly(payload);
};

const claimDueMonitors = async (): Promise<MonitorRow[]> =>
  await db.transaction(async (tx) => {
    const dueRows = await tx
      .select()
      .from(monitors)
      .where(
        and(eq(monitors.isActive, true), lte(monitors.nextCheckAt, new Date())),
      )
      .orderBy(monitors.nextCheckAt)
      .limit(BATCH_SIZE)
      .for("update", { skipLocked: true });
    if (dueRows.length === 0) return [];
    await Promise.all(
      dueRows.map((monitor) =>
        tx
          .update(monitors)
          .set({
            nextCheckAt: new Date(
              Date.now() + monitor.intervalMinutes * 60 * 1000,
            ),
          })
          .where(eq(monitors.id, monitor.id)),
      ),
    );
    return dueRows;
  });

const processSingleMonitor = async (monitor: MonitorRow): Promise<void> => {
  const checkedAt = new Date();
  const result = await executeHttpPing({
    url: monitor.url,
    method: monitor.method,
    timeoutSeconds: monitor.timeoutSeconds,
  });
  await db.insert(pingLogs).values({
    monitorId: monitor.id,
    ...result,
    checkedAt,
  });
  if (result.isUp) {
    const [updatedMonitor] = await db
      .update(monitors)
      .set({ status: "up", consecutiveFailures: 0, lastCheckedAt: checkedAt })
      .where(
        and(
          eq(monitors.id, monitor.id),
          eq(monitors.isActive, true),
          eq(monitors.url, monitor.url),
          eq(monitors.method, monitor.method),
        ),
      )
      .returning({ id: monitors.id });
    if (!updatedMonitor) return;

    const [resolvedIncident] = await db
      .update(incidents)
      .set({ resolvedAt: checkedAt })
      .where(
        and(
          eq(incidents.monitorId, monitor.id),
          isNull(incidents.resolvedAt),
        ),
      )
      .returning();

    if (resolvedIncident) {
      const downtimeSeconds = Math.max(
        1,
        Math.round(
          (checkedAt.getTime() - resolvedIncident.startedAt.getTime()) / 1000,
        ),
      );
      await dispatchAlert({
        type: "recovery",
        monitorId: monitor.id,
        incidentId: resolvedIncident.id,
        downtimeSeconds,
      });
      console.log(
        `[RECOVERY] Monitor "${monitor.name}" is back UP after ${downtimeSeconds}s!`,
      );
    }
    return;
  }
  const newFailureCount = monitor.consecutiveFailures + 1;
  const reachedThreshold = newFailureCount >= monitor.failureThreshold;
  const isNewlyDown = reachedThreshold && monitor.status !== "down";
  const [updatedMonitor] = await db
    .update(monitors)
    .set({
      consecutiveFailures: newFailureCount,
      lastCheckedAt: checkedAt,
      ...(reachedThreshold && { status: "down" }),
    })
    .where(
      and(
        eq(monitors.id, monitor.id),
        eq(monitors.isActive, true),
        eq(monitors.url, monitor.url),
        eq(monitors.method, monitor.method),
      ),
    )
    .returning({ id: monitors.id });
  if (!updatedMonitor) return;
  if (isNewlyDown) {
    const [currentMonitor] = await db
      .select({ status: monitors.status, isActive: monitors.isActive })
      .from(monitors)
      .where(eq(monitors.id, monitor.id))
      .limit(1);
    if (!currentMonitor?.isActive || currentMonitor.status !== "down") return;
    const [newIncident] = await db
      .insert(incidents)
      .values({
        monitorId: monitor.id,
        startedAt: checkedAt,
        cause: result.errorMessage ?? "Monitor check failed",
        isAlertSent: false,
      })
      .onConflictDoNothing()
      .returning();
    if (newIncident) {
      await dispatchAlert({
        type: "down",
        monitorId: monitor.id,
        incidentId: newIncident.id,
      });
      console.log(
        `[DOWN ALERT] Monitor "${monitor.name}" (${monitor.url}) is DOWN! Cause: ${newIncident.cause}`,
      );
    }
  }
};

const runPingCycle = async (): Promise<void> => {
  if (isWorkerRunning) return;
  isWorkerRunning = true;
  try {
    const dueMonitors = await claimDueMonitors();
    if (dueMonitors.length === 0) return;
    for (let i = 0; i < dueMonitors.length; i += CONCURRENCY_LIMIT) {
      const chunk = dueMonitors.slice(i, i + CONCURRENCY_LIMIT);
      await Promise.allSettled(
        chunk.map((monitor) => processSingleMonitor(monitor)),
      );
    }
  } catch (error) {
    console.error("[PingWorker] Error during ping cycle:", error);
  } finally {
    isWorkerRunning = false;
  }
};

export const startPingWorker = () => {
  const pingQueue = getPingQueue();
  const alertQueue = getAlertQueue();

  cron.schedule("*/5 * * * * *", () => {
    if (!bullSchedulerReady || !isRedisReady()) {
      void runPingCycle();
    }
  });

  if (pingQueue && alertQueue) {
    const conn = pingQueue.opts.connection as {
      on?: (event: string, cb: () => void) => void;
    };

    const syncScheduler = () => {
      void pingQueue
        .upsertJobScheduler(
          "upcheck-due-monitor-scheduler",
          { every: 5000 },
          {
            name: "poll-due-monitors",
            data: { tick: true },
          },
        )
        .then(() => {
          bullSchedulerReady = true;
          return pingQueue.add("initial-due-monitor-poll", { tick: true });
        })
        .catch(() => {
          bullSchedulerReady = false;
        });
    };

    conn?.on?.("ready", syncScheduler);
    conn?.on?.("error", () => {
      bullSchedulerReady = false;
    });
    conn?.on?.("close", () => {
      bullSchedulerReady = false;
    });

    createBullWorker<{ tick?: boolean }>(
      PING_QUEUE_NAME,
      async () => {
        await runPingCycle();
      },
      1,
    );

    createBullWorker<AlertJobPayload>(
      ALERT_QUEUE_NAME,
      async (payload) => {
        await sendAlertDirectly(payload);
      },
      CONCURRENCY_LIMIT,
    );

    syncScheduler();
    console.log(
      "Background Ping & Alert Workers initialized (BullMQ primary + 5s cron/direct alert resilience).",
    );
  } else {
    console.log(
      "Background Ping Worker started via node-cron (runs every 5s; set REDIS_URL to enable BullMQ).",
    );
  }

  void runPingCycle();
};
