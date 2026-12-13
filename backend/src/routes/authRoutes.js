import { Router } from "express";
import { createAuthController } from "../controllers/authController.js";
import { authenticate } from "../middleware/auth.js";
import { authRateLimiter } from "../middleware/authRateLimiter.js";
import { validate } from "../middleware/validate.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { loginSchema, registerSchema } from "../validators/authSchemas.js";

export function createAuthRouter(authService) {
  const router = Router();
  const controller = createAuthController(authService);

  router.post(
    "/register",
    authRateLimiter,
    validate(registerSchema, "body"),
    asyncHandler(controller.register),
  );

  router.post(
    "/login",
    authRateLimiter,
    validate(loginSchema, "body"),
    asyncHandler(controller.login),
  );

  router.get(
    "/me",
    authenticate(authService),
    asyncHandler(controller.me),
  );

  return router;
}
