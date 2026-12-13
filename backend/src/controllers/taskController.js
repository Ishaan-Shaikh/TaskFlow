export function createTaskController(taskService) {
  return {
    async listTasks(req, res) {
      const result = await taskService.list(
        req.user.id,
        req.validated.query,
      );
      res.json(result);
    },

    async getTask(req, res) {
      const task = await taskService.getById(
        req.user.id,
        req.validated.params.id,
      );
      res.json({ data: task });
    },

    async createTask(req, res) {
      const task = await taskService.create(
        req.user.id,
        req.validated.body,
      );
      res
        .status(201)
        .location(`/api/tasks/${task.id}`)
        .json({ data: task });
    },

    async updateTask(req, res) {
      const task = await taskService.update(
        req.user.id,
        req.validated.params.id,
        req.validated.body,
      );
      res.json({ data: task });
    },

    async deleteTask(req, res) {
      await taskService.remove(req.user.id, req.validated.params.id);
      res.status(204).send();
    },

    async getTaskStats(req, res) {
      const stats = await taskService.stats(req.user.id);
      res.json({ data: stats });
    },
  };
}
