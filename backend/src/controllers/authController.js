export function createAuthController(authService) {
  return {
    async register(req, res) {
      const result = await authService.register(req.validated.body);
      res.status(201).json({ data: result });
    },

    async login(req, res) {
      const result = await authService.login(req.validated.body);
      res.json({ data: result });
    },

    async me(req, res) {
      const user = await authService.getUser(req.user.id);
      res.json({ data: user });
    },
  };
}
