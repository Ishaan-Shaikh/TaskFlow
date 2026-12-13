import { randomUUID } from "node:crypto";
import { createSeedTasks } from "../data/seedTasks.js";
import { getDateKey, isOverdue } from "../utils/date.js";

const PRIORITY_WEIGHT = { high: 0, medium: 1, low: 2 };

function cloneTask(task) {
  return { ...task };
}

function comparePriority(a, b) {
  return PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority];
}

function compareDueDate(a, b, direction = "asc") {
  if (a.dueDate && b.dueDate) {
    const result = a.dueDate.localeCompare(b.dueDate);
    return direction === "asc" ? result : -result;
  }
  if (a.dueDate) return -1;
  if (b.dueDate) return 1;
  return 0;
}

function sortTasks(tasks, sort) {
  const sorted = [...tasks].sort((a, b) => {
    if (sort === "priority") {
      const priority = comparePriority(a, b);
      if (priority !== 0) return priority;
      return compareDueDate(a, b);
    }

    if (sort === "newest") {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }

    if (sort === "oldest") {
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    }

    if (sort === "due-desc") {
      return compareDueDate(a, b, "desc");
    }

    const due = compareDueDate(a, b);
    if (due !== 0) return due;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  return sorted;
}

function summarize(tasks) {
  const today = getDateKey();
  const total = tasks.length;
  const done = tasks.filter((task) => task.status === "done").length;
  const todo = tasks.filter((task) => task.status === "todo").length;
  const inProgress = tasks.filter(
    (task) => task.status === "in-progress",
  ).length;
  const overdue = tasks.filter((task) => isOverdue(task, today)).length;
  const dueToday = tasks.filter(
    (task) => task.dueDate === today && task.status !== "done",
  ).length;

  return {
    total,
    todo,
    inProgress,
    done,
    overdue,
    dueToday,
    active: total - done,
    completionRate: total ? Math.round((done / total) * 100) : 0,
  };
}

export function createInMemoryTaskRepository() {
  let tasks = createSeedTasks();

  function reset(nextTasks = createSeedTasks()) {
    tasks = nextTasks.map(cloneTask);
  }

  function findAll(userId, filters = {}) {
    const {
      scope = "all",
      search = "",
      status,
      priority,
      category,
      sort = "due-asc",
    } = filters;
    const today = getDateKey();
    const query = search.trim().toLowerCase();

    const filtered = tasks.filter((task) => {
      if (task.userId !== userId) return false;
      if (
        scope === "today" &&
        (task.dueDate !== today || task.status === "done")
      ) {
        return false;
      }
      if (
        scope === "upcoming" &&
        (!task.dueDate || task.dueDate <= today || task.status === "done")
      ) {
        return false;
      }
      if (scope === "completed" && task.status !== "done") return false;
      if (status && task.status !== status) return false;
      if (priority && task.priority !== priority) return false;
      if (category && task.category !== category) return false;
      if (query) {
        const haystack =
          `${task.title} ${task.description} ${task.category}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });

    const matching = sortTasks(filtered, sort);
    const total = matching.length;
    const limit = filters.limit ?? 50;
    const offset = filters.offset ?? 0;

    return {
      tasks: matching.slice(offset, offset + limit).map(cloneTask),
      total,
    };
  }

  function findById(userId, id) {
    const task = tasks.find(
      (item) => item.id === id && item.userId === userId,
    );
    return task ? cloneTask(task) : null;
  }

  function create(userId, task) {
    const stored = {
      ...task,
      id: randomUUID(),
      userId,
    };
    tasks.unshift(stored);
    return cloneTask(stored);
  }

  function update(userId, id, changes) {
    const index = tasks.findIndex(
      (task) => task.id === id && task.userId === userId,
    );
    if (index === -1) return null;

    const nextTask = {
      ...tasks[index],
      ...changes,
      id: tasks[index].id,
      userId: tasks[index].userId,
    };
    tasks[index] = nextTask;
    return cloneTask(nextTask);
  }

  function remove(userId, id) {
    const index = tasks.findIndex(
      (task) => task.id === id && task.userId === userId,
    );
    if (index === -1) return false;
    tasks.splice(index, 1);
    return true;
  }

  function stats(userId) {
    return summarize(tasks.filter((task) => task.userId === userId));
  }

  function platformStats() {
    return summarize(tasks);
  }

  function ownerCounts() {
    const counts = new Map();

    for (const task of tasks) {
      const current = counts.get(task.userId) || {
        userId: task.userId,
        taskCount: 0,
        completedCount: 0,
      };
      current.taskCount += 1;
      if (task.status === "done") current.completedCount += 1;
      counts.set(task.userId, current);
    }

    return [...counts.values()];
  }

  return {
    findAll,
    findById,
    create,
    update,
    remove,
    stats,
    platformStats,
    ownerCounts,
    reset,
  };
}
