import { useCallback, useEffect, useRef, useState } from "react";
import {
  createTask as createTaskRequest,
  deleteTask as deleteTaskRequest,
  fetchTasks,
  updateTask as updateTaskRequest,
} from "../services/tasksApi";

export function useTasks() {
  const [tasks, setTasks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const mounted = useRef(true);

  const load = useCallback(async () => {
    setIsLoading(true);

    try {
      const data = await fetchTasks();
      if (!mounted.current) return;
      setTasks(data);
      setError(null);
    } catch (loadError) {
      if (!mounted.current) return;
      setError(loadError.message || "Could not load your tasks.");
    } finally {
      if (mounted.current) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    load();
    return () => {
      mounted.current = false;
    };
  }, [load]);

  const createTask = useCallback(async (values) => {
    const task = await createTaskRequest(values);
    setTasks((current) => [task, ...current]);
    return task;
  }, []);

  const updateTask = useCallback(async (id, values) => {
    const task = await updateTaskRequest(id, values);
    setTasks((current) =>
      current.map((item) => (item.id === id ? task : item)),
    );
    return task;
  }, []);

  const deleteTask = useCallback(async (id) => {
    await deleteTaskRequest(id);
    setTasks((current) => current.filter((item) => item.id !== id));
  }, []);

  const moveTask = useCallback(
    (task, status) => updateTask(task.id, { ...task, status }),
    [updateTask],
  );

  const toggleTaskComplete = useCallback(
    (task) =>
      updateTask(task.id, {
        ...task,
        status: task.status === "done" ? "todo" : "done",
      }),
    [updateTask],
  );

  return {
    tasks,
    isLoading,
    error,
    refresh: load,
    createTask,
    updateTask,
    deleteTask,
    moveTask,
    toggleTaskComplete,
  };
}
