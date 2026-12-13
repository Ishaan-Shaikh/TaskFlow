import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";

function authRequired() {
  return new ApiError(
    401,
    "AUTH_REQUIRED",
    "Sign in to access this resource",
  );
}

export function authenticate(authService) {
  if (!authService) {
    throw new Error("authenticate requires an authService");
  }

  return asyncHandler(async (req, res, next) => {
    const header = req.get("authorization") || "";
    const match = /^Bearer\s+(.+)$/i.exec(header.trim());

    if (!match) throw authRequired();

    req.user = await authService.authenticateToken(match[1].trim());
    next();
  });
}

export function authorize(...roles) {
  return function authorizeRoles(req, res, next) {
    if (!req.user) {
      next(authRequired());
      return;
    }

    if (roles.length && !roles.includes(req.user.role)) {
      next(
        new ApiError(
          403,
          "FORBIDDEN",
          "You do not have permission to perform this action",
        ),
      );
      return;
    }

    next();
  };
}
