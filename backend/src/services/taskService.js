import { ApiError } from "../utils/ApiError.js";

function notFound() {
  return new ApiError(404, "TASK_NOT_FOUND", "Task not found");
}

export function createTaskService(repository) {
  async function list(userId, filters) {
    const { tasks, total } = await repository.findAll(userId, filters);
    const { limit = 50, offset = 0 } = filters;

    return {
      data: tasks,
      meta: {
        total,
        count: tasks.length,
        limit,
        offset,
        hasMore: offset + tasks.length < total,
        filters: {
          scope: filters.scope,
          search: filters.search || "",
          status: filters.status || null,
          priority: filters.priority || null,
          category: filters.category || null,
          sort: filters.sort,
        },
      },
    };
  }

  async function getById(userId, id) {
    const task = await repository.findById(userId, id);
    if (!task) throw notFound();
    return task;
  }

  async function create(userId, input) {
    const now = new Date().toISOString();
    return repository.create(userId, {
      ...input,
      completedAt: input.status === "done" ? now : null,
      createdAt: now,
      updatedAt: now,
    });
  }

  async function update(userId, id, changes) {
    const existing = await repository.findById(userId, id);
    if (!existing) throw notFound();

    const status = changes.status ?? existing.status;
    const now = new Date().toISOString();
    const completedAt =
      status === "done" ? existing.completedAt || now : null;

    return repository.update(userId, id, {
      ...changes,
      status,
      completedAt,
      updatedAt: now,
    });
  }

  async function remove(userId, id) {
    const removed = await repository.remove(userId, id);
    if (!removed) throw notFound();
  }

  async function stats(userId) {
    return repository.stats(userId);
  }

  return {
    list,
    getById,
    create,
    update,
    remove,
    stats,
  };
}
