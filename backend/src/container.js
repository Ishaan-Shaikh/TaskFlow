import { env } from "./config/env.js";
import { pool } from "./db/pool.js";
import { createInMemoryTaskRepository } from "./repositories/inMemoryTaskRepository.js";
import { createInMemoryUserRepository } from "./repositories/inMemoryUserRepository.js";
import { createPostgresTaskRepository } from "./repositories/postgresTaskRepository.js";
import { createPostgresUserRepository } from "./repositories/postgresUserRepository.js";
import { createAdminService } from "./services/adminService.js";
import { createAuthService } from "./services/authService.js";
import { createTaskService } from "./services/taskService.js";

export function createContainer() {
  const isMemory = env.repository === "memory";
  const taskRepository = isMemory
    ? createInMemoryTaskRepository()
    : createPostgresTaskRepository(pool);
  const userRepository = isMemory
    ? createInMemoryUserRepository()
    : createPostgresUserRepository(pool);

  return {
    repositories: { tasks: taskRepository, users: userRepository },
    taskRepository,
    userRepository,
    taskService: createTaskService(taskRepository),
    authService: createAuthService({ userRepository }),
    adminService: createAdminService({ userRepository, taskRepository }),
    async healthCheck() {
      if (isMemory) return { engine: "memory" };
      await pool.query("select 1");
      return { engine: "postgres" };
    },
    async close() {
      if (!isMemory) await pool.end();
    },
  };
}
