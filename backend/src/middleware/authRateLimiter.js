import { rateLimit } from "express-rate-limit";
import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";

export const authRateLimiter = rateLimit({
  windowMs: env.rateLimitWindowMs,
  limit: env.authRateLimitMax,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  skip: () => env.isTest,
  handler(req, res, next) {
    next(
      new ApiError(
        429,
        "RATE_LIMITED",
        "Too many sign-in attempts. Please try again later.",
      ),
    );
  },
});
