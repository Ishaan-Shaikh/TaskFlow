import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";

export function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    next(error);
    return;
  }

  let statusCode = 500;
  let code = "INTERNAL_SERVER_ERROR";
  let message = "An unexpected error occurred";
  let details;

  if (error instanceof ApiError) {
    statusCode = error.statusCode;
    code = error.code;
    message = error.message;
    details = error.details;
  } else if (error.type === "entity.parse.failed") {
    statusCode = 400;
    code = "INVALID_JSON";
    message = "Request body contains invalid JSON";
  } else if (error.type === "entity.too.large") {
    statusCode = 413;
    code = "PAYLOAD_TOO_LARGE";
    message = "Request body is too large";
  }

  if (statusCode >= 500) {
    console.error("Unhandled API error", {
      requestId: req.id,
      method: req.method,
      url: req.originalUrl,
      error,
    });
  }

  const payload = {
    error: {
      code,
      message,
      requestId: req.id,
    },
  };

  if (details) payload.error.details = details;
  if (!env.isProduction && !env.isTest && statusCode >= 500) {
    payload.error.stack = error.stack;
  }

  res.status(statusCode).json(payload);
}
