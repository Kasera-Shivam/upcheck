import { Queue, Worker, type JobsOptions } from "bullmq";
import IORedis from "ioredis";
import env from "../config/env";

export const PING_QUEUE_NAME = "upcheck-ping-checks";
export const ALERT_QUEUE_NAME = "upcheck-alert-notifications";

export type AlertJobPayload =
  | { type: "down"; monitorId: string; incidentId: string }
  | {
      type: "recovery";
      monitorId: string;
      incidentId: string;
      downtimeSeconds: number;
    };

export const defaultJobOptions: JobsOptions = {
  attempts: 3,
  backoff: { type: "exponential", delay: 2000 },
  removeOnComplete: { count: 200 },
  removeOnFail: { count: 500 },
};

let redisConnection: IORedis | null = null;
let pingQueue: Queue<{ tick?: boolean }> | null = null;
let alertQueue: Queue<AlertJobPayload> | null = null;
let redisHealthy = false;
let lastErrorLoggedAt = 0;

const logRedisWarning = (message: string) => {
  const now = Date.now();
  if (now - lastErrorLoggedAt > 15000) {
    lastErrorLoggedAt = now;
    console.warn(
      `[Redis Fallback] ${message} - using node-cron & direct alerts.`,
    );
  }
};

export const isRedisReady = (): boolean =>
  Boolean(env.REDIS_URL && redisHealthy);

export const getRedisConnection = (): IORedis | null => {
  if (!env.REDIS_URL) return null;
  if (!redisConnection) {
    redisConnection = new IORedis(env.REDIS_URL, {
      maxRetriesPerRequest: null,
      enableReadyCheck: true,
      lazyConnect: true,
      retryStrategy: (times) => Math.min(times * 1000, 10000),
    });
    redisConnection.on("ready", () => {
      redisHealthy = true;
      console.log("Redis connection ready for BullMQ.");
    });
    redisConnection.on("close", () => {
      redisHealthy = false;
    });
    redisConnection.on("end", () => {
      redisHealthy = false;
    });
    redisConnection.on("error", (err) => {
      redisHealthy = false;
      logRedisWarning(err.message);
    });
    void redisConnection.connect().catch((err: Error) => {
      redisHealthy = false;
      logRedisWarning(err.message);
    });
  }
  return redisConnection;
};

export const getPingQueue = (): Queue<{ tick?: boolean }> | null => {
  const conn = getRedisConnection();
  if (!conn) return null;
  if (!pingQueue)
    pingQueue = new Queue<{ tick?: boolean }>(PING_QUEUE_NAME, {
      connection: conn,
      defaultJobOptions,
    });
  return pingQueue;
};

export const getAlertQueue = (): Queue<AlertJobPayload> | null => {
  const conn = getRedisConnection();
  if (!conn) return null;
  if (!alertQueue)
    alertQueue = new Queue<AlertJobPayload>(ALERT_QUEUE_NAME, {
      connection: conn,
      defaultJobOptions,
    });
  return alertQueue;
};

export const createBullWorker = <TData>(
  queueName: string,
  processor: (jobData: TData) => Promise<void>,
  concurrency = 10,
): Worker<TData> | null => {
  const conn = getRedisConnection();
  if (!conn) return null;
  const worker = new Worker<TData>(
    queueName,
    async (job) => await processor(job.data),
    { connection: conn, concurrency },
  );
  worker.on("error", (err) => {
    redisHealthy = false;
    logRedisWarning(`${queueName} worker error: ${err.message}`);
  });
  worker.on("failed", (job, err) => {
    console.error(
      `[BullMQ:${queueName}] Job ${job?.id ?? "unknown"} failed:`,
      err.message,
    );
  });
  return worker;
};
