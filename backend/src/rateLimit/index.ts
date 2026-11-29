import rateLimit from "express-rate-limit";

const MINUTE_MS = 60 * 1000;

const createLimiter = ({
  windowMs,
  limit,
  message,
  onlyFailures = false,
}: {
  windowMs: number;
  limit: number;
  message: string;
  onlyFailures?: boolean;
}) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    skipSuccessfulRequests: onlyFailures,
    message: { message },
  });

export const signupLimiter = createLimiter({
  windowMs: 60 * MINUTE_MS,
  limit: 10,
  message: "Too many signup attempts. Please try again in an hour.",
});

export const verifyOtpLimiter = createLimiter({
  windowMs: 15 * MINUTE_MS,
  limit: 10,
  message: "Too many verification attempts. Please try again later.",
  onlyFailures: true,
});

export const loginLimiter = createLimiter({
  windowMs: 15 * MINUTE_MS,
  limit: 10,
  message: "Too many failed login attempts. Please try again in 15 minutes.",
  onlyFailures: true,
});

export const passwordResetLimiter = createLimiter({
  windowMs: 15 * MINUTE_MS,
  limit: 5,
  message: "Too many password reset requests. Please try again in 15 minutes.",
});

export const changePasswordLimiter = createLimiter({
  windowMs: 15 * MINUTE_MS,
  limit: 5,
  message:
    "Too many failed password change attempts. Please try again in 15 minutes.",
  onlyFailures: true,
});

export const adminLoginLimiter = createLimiter({
  windowMs: 15 * MINUTE_MS,
  limit: 5,
  message: "Too many failed admin login attempts. Please try again later.",
  onlyFailures: true,
});
