import constant from "../config/constant";
import type { NextFunction, Request, Response } from "express";
import createHttpError from "http-errors";
import { and, eq } from "drizzle-orm";
import db from "../db";
import { admins, sessions } from "../db/schema";
import { hashToken } from "../utils/crypto";
import { clearAdminSessionCookie } from "../utils/response";

export const isAdminAuthenticated = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const rawToken = req.cookies?.[constant.ADMIN_SESSION_COOKIE_NAME];
    if (!rawToken || typeof rawToken !== "string")
      throw new createHttpError.Unauthorized("Admin authentication required.");
    const tokenHash = hashToken(rawToken);
    const [row] = await db
      .select({
        sessionId: sessions.id,
        expiresAt: sessions.expiresAt,
        admin: {
          id: admins.id,
          name: admins.name,
          email: admins.email,
          isActive: admins.isActive,
          lastLoginAt: admins.lastLoginAt,
          createdAt: admins.createdAt,
          updatedAt: admins.updatedAt,
        },
      })
      .from(sessions)
      .innerJoin(admins, eq(sessions.adminId, admins.id))
      .where(
        and(eq(sessions.token, tokenHash), eq(sessions.actorType, "admin")),
      )
      .limit(1);
    if (!row || !row.admin.isActive) {
      clearAdminSessionCookie(res);
      throw new createHttpError.Unauthorized(
        "Invalid or inactive admin session.",
      );
    }
    if (row.expiresAt.getTime() < Date.now()) {
      await db.delete(sessions).where(eq(sessions.id, row.sessionId));
      clearAdminSessionCookie(res);
      throw new createHttpError.Unauthorized("Admin session expired.");
    }
    req.admin = row.admin;
    req.adminSessionId = row.sessionId;
    next();
  } catch (error) {
    next(error);
  }
};
