import express from "express";
import {
  loginLimiter,
  passwordResetLimiter,
  signupLimiter,
  verifyOtpLimiter,
} from "../rateLimit";
import { isAuthenticated } from "../middlewares/auth.middleware";
import { validateSchema } from "../middlewares/validate.middleware";
import authSchema from "../modules/auth/auth.schema";
import authController from "../modules/auth/auth.controller";

const router = express.Router();

router.post(
  "/create",
  signupLimiter,
  validateSchema({ body: authSchema.CreateAccountSchema }),
  authController.createAccount,
);

router.post(
  "/verify",
  verifyOtpLimiter,
  validateSchema({ body: authSchema.VerifyAccountSchema }),
  authController.verifyAccount,
);

router.post(
  "/resend-otp",
  signupLimiter,
  validateSchema({ body: authSchema.EmailSchema }),
  authController.resendOtp,
);

router.post(
  "/login",
  loginLimiter,
  validateSchema({ body: authSchema.LoginSchema }),
  authController.login,
);

router.post(
  "/forgot-password",
  passwordResetLimiter,
  validateSchema({ body: authSchema.EmailSchema }),
  authController.forgotPassword,
);

router.post(
  "/reset-password",
  passwordResetLimiter,
  validateSchema({ body: authSchema.ResetPasswordSchema }),
  authController.resetPassword,
);

router.post(
  "/logout",
  isAuthenticated,
  validateSchema({ query: authSchema.LogoutQuerySchema }),
  authController.logout,
);

export default router;
