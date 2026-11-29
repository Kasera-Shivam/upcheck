import express from "express";
import { adminLoginLimiter } from "../rateLimit";
import { validateSchema } from "../middlewares/validate.middleware";
import { isAdminAuthenticated } from "../middlewares/admin-auth.middleware";
import adminSchema from "../modules/admin/admin.schema";
import adminController from "../modules/admin/admin.controller";
import { createIdParamSchema } from "../schemas/common.schema";

const router = express.Router();

router.post(
  "/login",
  adminLoginLimiter,
  validateSchema({ body: adminSchema.AdminLoginSchema }),
  adminController.login,
);

router.post("/logout", isAdminAuthenticated, adminController.logout);
router.get("/me", isAdminAuthenticated, adminController.me);
router.get("/overview", isAdminAuthenticated, adminController.overview);

router.get(
  "/users",
  isAdminAuthenticated,
  validateSchema({ query: adminSchema.AdminUsersQuerySchema }),
  adminController.users,
);

router.get(
  "/monitors",
  isAdminAuthenticated,
  validateSchema({ query: adminSchema.AdminMonitorsQuerySchema }),
  adminController.monitors,
);

router.get("/plans", isAdminAuthenticated, adminController.plans);

router.post(
  "/plans",
  isAdminAuthenticated,
  validateSchema({ body: adminSchema.CreatePlanSchema }),
  adminController.createPlan,
);

router.patch(
  "/plans/:plan_id",
  isAdminAuthenticated,
  validateSchema({
    params: createIdParamSchema("plan_id"),
    body: adminSchema.TogglePlanSchema,
  }),
  adminController.updatePlan,
);

router.get(
  "/payments",
  isAdminAuthenticated,
  validateSchema({ query: adminSchema.AdminPaymentsQuerySchema }),
  adminController.payments,
);

export default router;
