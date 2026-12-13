import { toPublicUser } from "./authService.js";
import { ApiError } from "../utils/ApiError.js";

function userNotFound() {
  return new ApiError(404, "USER_NOT_FOUND", "User not found");
}

function cannotModifySelf() {
  return new ApiError(
    403,
    "CANNOT_MODIFY_SELF",
    "You cannot change or delete your own admin account here",
  );
}

function lastAdmin() {
  return new ApiError(
    409,
    "LAST_ADMIN",
    "At least one admin account must remain",
  );
}

export function createAdminService({ userRepository, taskRepository } = {}) {
  if (!userRepository || !taskRepository) {
    throw new Error(
      "createAdminService requires a userRepository and taskRepository",
    );
  }

  async function listUsers(filters) {
    const [{ users, total }, ownerCounts] = await Promise.all([
      userRepository.list(filters),
      taskRepository.ownerCounts(),
    ]);
    const { limit = 20, offset = 0 } = filters;
    const counts = new Map(
      ownerCounts.map((row) => [row.userId, row]),
    );

    return {
      data: users.map((user) => {
        const count = counts.get(user.id);
        return {
          ...toPublicUser(user),
          taskCount: count?.taskCount ?? 0,
          completedCount: count?.completedCount ?? 0,
        };
      }),
      meta: {
        total,
        count: users.length,
        limit,
        offset,
        hasMore: offset + users.length < total,
        filters: {
          search: filters.search || "",
          role: filters.role || null,
        },
      },
    };
  }

  async function getStats() {
    const [users, tasks, ownerCounts] = await Promise.all([
      userRepository.stats(),
      taskRepository.platformStats(),
      taskRepository.ownerCounts(),
    ]);

    const busiest = [...ownerCounts]
      .sort((a, b) => b.taskCount - a.taskCount)
      .slice(0, 5);

    const topUsers = (
      await Promise.all(
        busiest.map(async (count) => {
          const user = await userRepository.findById(count.userId);
          if (!user) return null;
          return { ...toPublicUser(user), ...count };
        }),
      )
    ).filter(Boolean);

    return {
      users,
      tasks,
      topUsers,
      generatedAt: new Date().toISOString(),
    };
  }

  async function updateUserRole(actorId, userId, role) {
    if (actorId === userId) throw cannotModifySelf();

    const target = await userRepository.findById(userId);
    if (!target) throw userNotFound();

    if (target.role === "admin" && role !== "admin") {
      const { admins } = await userRepository.stats();
      if (admins <= 1) throw lastAdmin();
    }

    const updated = await userRepository.updateRole(userId, role);
    if (!updated) throw userNotFound();
    return toPublicUser(updated);
  }

  async function deleteUser(actorId, userId) {
    if (actorId === userId) throw cannotModifySelf();

    const target = await userRepository.findById(userId);
    if (!target) throw userNotFound();

    if (target.role === "admin") {
      const { admins } = await userRepository.stats();
      if (admins <= 1) throw lastAdmin();
    }

    await userRepository.remove(userId);
    return toPublicUser(target);
  }

  return {
    listUsers,
    getStats,
    updateUserRole,
    deleteUser,
  };
}
