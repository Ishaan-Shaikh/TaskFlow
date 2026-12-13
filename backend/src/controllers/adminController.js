export function createAdminController(adminService) {
  return {
    async listUsers(req, res) {
      const result = await adminService.listUsers(req.validated.query);
      res.json(result);
    },

    async getStats(req, res) {
      const stats = await adminService.getStats();
      res.json({ data: stats });
    },

    async updateUserRole(req, res) {
      const user = await adminService.updateUserRole(
        req.user.id,
        req.validated.params.id,
        req.validated.body.role,
      );
      res.json({ data: user });
    },

    async deleteUser(req, res) {
      await adminService.deleteUser(
        req.user.id,
        req.validated.params.id,
      );
      res.status(204).send();
    },
  };
}
