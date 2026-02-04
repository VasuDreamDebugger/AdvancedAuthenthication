import { Router } from "express";
import {
  registerHandler,
  verifyEmailHandler,
  loginHandler,
  verifyRefreshToken,
  LogoutHandler,
  forgotPasswordHandler,
  resetPasswordHandler,
} from "../controllers/auth/auth.controller";
import { asyncHandler } from "../lib/asyncHandler";
import {
  googleAuthStartHandler,
  googleAuthCallbackHandler,
  twoFactorSetupHandler,
  twoFactorVerifyHandler,
} from "../controllers/auth/OAuth.controller";

import requireAuth from "../middleware/requireAuth";

const router = Router();

router.post("/register", asyncHandler(registerHandler));

router.get("/verify-email", asyncHandler(verifyEmailHandler));

router.post("/login", asyncHandler(loginHandler));
router.get("/refresh", asyncHandler(verifyRefreshToken));
router.get("/logout", asyncHandler(LogoutHandler));
router.post("/forgot-password", asyncHandler(forgotPasswordHandler));
router.post("/reset-password", asyncHandler(resetPasswordHandler));
router.get("/google", googleAuthStartHandler);
router.get("/google/callback", googleAuthCallbackHandler);
router.post("/2fa/setup", requireAuth, asyncHandler(twoFactorSetupHandler));
router.post("/2fa/verify", requireAuth, asyncHandler(twoFactorVerifyHandler));

export default router;
