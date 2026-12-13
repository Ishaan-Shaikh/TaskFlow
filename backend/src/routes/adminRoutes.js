import { Router } from "express";
import { createAdminController } from "../controllers/adminController.js";
import { validate } from "../middleware/validate.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  adminUserQuerySchema,
  userRoleSchema,
  userIdSchema,
} from "../validators/authSchemas.js";

export function createAdminRouter(adminService) {
  const router = Router();
  const controller = createAdminController(adminService);

  router.get(
    "/users",
    validate(adminUserQuerySchema, "query"),
    asyncHandler(controller.listUsers),
  );

  router.patch(
    "/users/:id/role",
    validate(userIdSchema, "params"),
    validate(userRoleSchema, "body"),
    asyncHandler(controller.updateUserRole),
  );

  router.delete(
    "/users/:id",
    validate(userIdSchema, "params"),
    asyncHandler(controller.deleteUser),
  );

  router.get("/stats", asyncHandler(controller.getStats));

  return router;
}
