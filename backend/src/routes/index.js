import { Router } from "express";
import { env } from "../config/env.js";
import { authenticate, authorize } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { createAdminRouter } from "./adminRoutes.js";
import { createAuthRouter } from "./authRoutes.js";
import { createTaskRouter } from "./taskRoutes.js";

export function createApiRouter({
  taskService,
  authService,
  adminService,
  healthCheck,
} = {}) {
  const router = Router();

  router.get("/", (req, res) => {
    res.json({
      data: {
        name: "TaskFlow API",
        version: "1.0.0",
        status: "ready",
        health: "/api/health",
        auth: "/api/auth",
        tasks: "/api/tasks",
        taskStats: "/api/tasks/stats",
        admin: "/api/admin",
      },
    });
  });

  router.get(
    "/health",
    asyncHandler(async (req, res) => {
      let database = { status: "not_configured" };

      if (healthCheck) {
        try {
          const result = (await healthCheck()) || {};
          database = { status: "up", ...result };
        } catch (error) {
          database = { status: "down" };
          console.error("Health check failed", {
            requestId: req.id,
            message: error.message,
          });
        }
      }

      const healthy = database.status !== "down";

      res.status(healthy ? 200 : 503).json({
        status: healthy ? "ok" : "degraded",
        service: "taskflow-api",
        environment: env.nodeEnv,
        database,
        uptime: Math.round(process.uptime()),
        timestamp: new Date().toISOString(),
      });
    }),
  );

  router.use("/auth", createAuthRouter(authService));

  router.use(
    "/tasks",
    authenticate(authService),
    createTaskRouter(taskService),
  );

  router.use(
    "/admin",
    authenticate(authService),
    authorize("admin"),
    createAdminRouter(adminService),
  );

  return router;
}
