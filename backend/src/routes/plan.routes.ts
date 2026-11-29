import express from "express";
import { isAuthenticated } from "../middlewares/auth.middleware";
import { validateSchema } from "../middlewares/validate.middleware";
import planSchema from "../modules/plan/plan.schema";
import planController from "../modules/plan/plan.controller";

const router = express.Router();

router.get("/list", planController.getAvailablePlans);

router.get(
  "/history",
  isAuthenticated,
  validateSchema({ query: planSchema.PaymentHistoryQuerySchema }),
  planController.getPaymentHistory,
);

router.post(
  "/create-order",
  isAuthenticated,
  validateSchema({ body: planSchema.CreateOrderSchema }),
  planController.createUpgradeOrder,
);

router.post(
  "/record-failure",
  isAuthenticated,
  validateSchema({ body: planSchema.RecordFailedPaymentSchema }),
  planController.recordFailedPayment,
);

router.post(
  "/record-cancellation",
  isAuthenticated,
  validateSchema({ body: planSchema.RecordCancelledPaymentSchema }),
  planController.recordCancelledPayment,
);

router.post(
  "/verify-payment",
  isAuthenticated,
  validateSchema({ body: planSchema.VerifyPaymentSchema }),
  planController.verifyAndActivatePlan,
);

export default router;
