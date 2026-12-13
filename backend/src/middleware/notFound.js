import { ApiError } from "../utils/ApiError.js";

export function notFoundHandler(req, res, next) {
  next(
    new ApiError(
      404,
      "ROUTE_NOT_FOUND",
      `No route matches ${req.method} ${req.originalUrl}`,
    ),
  );
}
