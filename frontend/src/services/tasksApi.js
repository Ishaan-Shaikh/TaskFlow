import { apiRequest } from "./apiClient";

function toPayload(values) {
  return {
    title: values.title?.trim() || "",
    description: values.description?.trim() || "",
    status: values.status || "todo",
    priority: values.priority || "medium",
    category: values.category || "Design",
    dueDate: values.dueDate || null,
  };
}

export async function fetchTasks() {
  const limit = 100;
  const tasks = [];
  let offset = 0;
  let total = Infinity;

  while (tasks.length < total) {
    const body = await apiRequest(
      `/tasks?limit=${limit}&offset=${offset}&sort=due-asc`,
    );
    tasks.push(...body.data);
    total = body.meta.total;
    offset += body.data.length;
    if (!body.data.length) break;
  }

  return tasks;
}

export async function createTask(values) {
  const body = await apiRequest("/tasks", {
    method: "POST",
    body: JSON.stringify(toPayload(values)),
  });
  return body.data;
}

export async function updateTask(id, values) {
  const body = await apiRequest(`/tasks/${id}`, {
    method: "PATCH",
    body: JSON.stringify(toPayload(values)),
  });
  return body.data;
}

export async function deleteTask(id) {
  await apiRequest(`/tasks/${id}`, { method: "DELETE" });
}
