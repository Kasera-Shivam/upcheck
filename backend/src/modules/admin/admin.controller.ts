import type { NextFunction, Request, Response } from "express";
import adminService from "./admin.service";
import {
  clearAdminSessionCookie,
  sendSuccess,
  setAdminSessionCookie,
} from "../../utils/response";
import type {
  AdminLoginSchema,
  AdminMonitorsQuerySchema,
  AdminPaymentsQuerySchema,
  AdminUsersQuerySchema,
  CreatePlanSchema,
  TogglePlanSchema,
} from "./admin.schema";
import type { IdParam } from "../../schemas/common.schema";

const login = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = req.body as AdminLoginSchema;
    const { admin, sessionToken, expiresAt } = await adminService.loginAdmin(
      body,
      { userAgent: req.header("user-agent"), ipAddress: req.ip },
    );
    setAdminSessionCookie(res, sessionToken, expiresAt);
    return sendSuccess(res, {
      message: "Admin login successful.",
      data: { admin },
    });
  } catch (error) {
    next(error);
  }
};

const logout = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const message = await adminService.logoutAdmin(req.adminSessionId);
    clearAdminSessionCookie(res);
    return sendSuccess(res, { message });
  } catch (error) {
    next(error);
  }
};

const me = async (req: Request, res: Response, next: NextFunction) => {
  try {
    return sendSuccess(res, { data: { admin: req.admin } });
  } catch (error) {
    next(error);
  }
};

const overview = async (
  _req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const data = await adminService.getOverview();
    return sendSuccess(res, { data });
  } catch (error) {
    next(error);
  }
};

const users = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = res.locals["query"] as AdminUsersQuerySchema;
    const data = await adminService.listUsers(query);
    return sendSuccess(res, { data });
  } catch (error) {
    next(error);
  }
};

const monitors = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = res.locals["query"] as AdminMonitorsQuerySchema;
    const data = await adminService.listMonitorsSafe(query);
    return sendSuccess(res, { data });
  } catch (error) {
    next(error);
  }
};

const plans = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const plansList = await adminService.listPlans();
    return sendSuccess(res, { data: { plans: plansList } });
  } catch (error) {
    next(error);
  }
};

const createPlan = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = req.body as CreatePlanSchema;
    const plan = await adminService.createPlan(body);
    return sendSuccess(res, {
      status: 201,
      message: "Plan created successfully.",
      data: { plan },
    });
  } catch (error) {
    next(error);
  }
};

const updatePlan = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { plan_id } = res.locals["params"] as IdParam<"plan_id">;
    const body = req.body as TogglePlanSchema;
    const plan = await adminService.updatePlan(plan_id, body);
    return sendSuccess(res, {
      message: "Plan updated successfully.",
      data: { plan },
    });
  } catch (error) {
    next(error);
  }
};

const payments = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = res.locals["query"] as AdminPaymentsQuerySchema;
    const data = await adminService.listPayments(query);
    return sendSuccess(res, { data });
  } catch (error) {
    next(error);
  }
};

export default {
  login,
  logout,
  me,
  overview,
  users,
  monitors,
  plans,
  createPlan,
  updatePlan,
  payments,
};
