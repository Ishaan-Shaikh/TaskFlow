import { rateLimit } from "express-rate-limit";
import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";

export const apiRateLimiter = rateLimit({
  windowMs: env.rateLimitWindowMs,
  limit: env.rateLimitMax,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  skip: () => env.isTest,
  handler(req, res, next) {
    next(
      new ApiError(
        429,
        "RATE_LIMITED",
        "Too many requests. Please try again later.",
      ),
    );
  },
});
