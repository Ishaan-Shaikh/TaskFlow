export const STATUSES = [
  { value: "todo", label: "To do", icon: "circle" },
  { value: "in-progress", label: "In progress", icon: "play" },
  { value: "done", label: "Done", icon: "check-circle" },
];

export const PRIORITIES = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
];

export const CATEGORIES = [
  { name: "Design", color: "#8b5cf6" },
  { name: "Development", color: "#3b82f6" },
  { name: "Marketing", color: "#f59e0b" },
  { name: "Research", color: "#14b8a6" },
  { name: "Personal", color: "#ec4899" },
];

const PRIORITY_WEIGHT = { high: 0, medium: 1, low: 2 };

export function getDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getDateOffset(days) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + days);
  return getDateKey(date);
}

export function parseDateKey(dateKey) {
  if (!dateKey) return null;
  const [year, month, day] = dateKey.split("-").map(Number);
  if (!year || !month || !day) return null;
  return new Date(year, month - 1, day);
}

export function isOverdue(task) {
  if (!task.dueDate || task.status === "done") return false;
  return task.dueDate < getDateKey();
}

export function formatDueDate(dateKey) {
  const date = parseDateKey(dateKey);
  if (!date) return "";

  const today = parseDateKey(getDateKey());
  const diff = Math.round((date.getTime() - today.getTime()) / 86_400_000);

  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";

  if (diff > 1 && diff < 7) {
    return date.toLocaleDateString("en-US", { weekday: "short" });
  }

  const options = { month: "short", day: "numeric" };
  if (date.getFullYear() !== today.getFullYear()) {
    options.year = "numeric";
  }
  return date.toLocaleDateString("en-US", options);
}

export function getCategoryMeta(name) {
  return CATEGORIES.find((category) => category.name === name) || CATEGORIES[0];
}

export function getStatusMeta(status) {
  return STATUSES.find((item) => item.value === status) || STATUSES[0];
}

export function getPriorityMeta(priority) {
  return PRIORITIES.find((item) => item.value === priority) || PRIORITIES[0];
}

export function getInitials(name = "TaskFlow User") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export function getGreeting(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export function filterTasks(tasks, filters) {
  const {
    scope = "all",
    category = "all",
    priority = "all",
    search = "",
    sort = "due-asc",
  } = filters || {};
  const today = getDateKey();
  const query = search.trim().toLowerCase();

  const filtered = tasks.filter((task) => {
    if (scope === "today" && (task.dueDate !== today || task.status === "done")) {
      return false;
    }
    if (
      scope === "upcoming" &&
      (!task.dueDate || task.dueDate <= today || task.status === "done")
    ) {
      return false;
    }
    if (scope === "completed" && task.status !== "done") return false;
    if (category !== "all" && task.category !== category) return false;
    if (priority !== "all" && task.priority !== priority) return false;
    if (query) {
      const haystack = `${task.title} ${task.description} ${task.category}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });

  return filtered.sort((a, b) => {
    if (sort === "priority") {
      const priorityDiff =
        PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority];
      if (priorityDiff !== 0) return priorityDiff;
    }

    if (sort === "newest") {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }

    // due-asc is the default and also the tie-breaker for priority.
    if (a.dueDate && b.dueDate) {
      const dueDiff = a.dueDate.localeCompare(b.dueDate);
      if (dueDiff !== 0) return dueDiff;
    } else if (a.dueDate) {
      return -1;
    } else if (b.dueDate) {
      return 1;
    }

    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}
