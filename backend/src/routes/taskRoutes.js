import { Router } from "express";
import { createTaskController } from "../controllers/taskController.js";
import { validate } from "../middleware/validate.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  createTaskSchema,
  taskIdSchema,
  taskQuerySchema,
  updateTaskSchema,
} from "../validators/taskSchemas.js";

export function createTaskRouter(taskService) {
  const router = Router();
  const controller = createTaskController(taskService);

  router.get("/stats", asyncHandler(controller.getTaskStats));

  router.get(
    "/",
    validate(taskQuerySchema, "query"),
    asyncHandler(controller.listTasks),
  );

  router.post(
    "/",
    validate(createTaskSchema, "body"),
    asyncHandler(controller.createTask),
  );

  router.get(
    "/:id",
    validate(taskIdSchema, "params"),
    asyncHandler(controller.getTask),
  );

  router.patch(
    "/:id",
    validate(taskIdSchema, "params"),
    validate(updateTaskSchema, "body"),
    asyncHandler(controller.updateTask),
  );

  router.delete(
    "/:id",
    validate(taskIdSchema, "params"),
    asyncHandler(controller.deleteTask),
  );

  return router;
}
