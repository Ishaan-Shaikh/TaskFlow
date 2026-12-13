import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "./config/env.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { notFoundHandler } from "./middleware/notFound.js";
import { apiRateLimiter } from "./middleware/rateLimiter.js";
import { requestId } from "./middleware/requestId.js";
import { createApiRouter } from "./routes/index.js";
import { ApiError } from "./utils/ApiError.js";

export function createApp({
  taskService,
  authService,
  adminService,
  healthCheck,
} = {}) {
  if (!taskService || !authService || !adminService) {
    throw new Error(
      "createApp requires taskService, authService, and adminService instances",
    );
  }

  const app = express();

  app.disable("x-powered-by");
  if (env.trustProxy) app.set("trust proxy", 1);

  app.use(requestId);
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" },
    }),
  );
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || env.corsOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(
          new ApiError(
            403,
            "CORS_ORIGIN_DENIED",
            "This origin is not allowed to access the API",
          ),
        );
      },
      methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization", "X-Request-Id"],
      exposedHeaders: ["X-Request-Id", "Location"],
      optionsSuccessStatus: 204,
      maxAge: 86_400,
    }),
  );

  if (!env.isTest) {
    morgan.token("request-id", (req) => req.id);
    app.use(
      morgan(
        ":request-id :method :url :status :response-time ms - :res[content-length]",
      ),
    );
  }

  app.use(express.json({ limit: "100kb" }));

  app.get("/", (req, res) => {
    res.json({
      name: "TaskFlow API",
      version: "1.0.0",
      status: "ready",
      documentation: "/api",
      health: "/api/health",
    });
  });

  app.use("/api", (req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    next();
  });
  app.use(
    "/api",
    apiRateLimiter,
    createApiRouter({
      taskService,
      authService,
      adminService,
      healthCheck,
    }),
  );

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
