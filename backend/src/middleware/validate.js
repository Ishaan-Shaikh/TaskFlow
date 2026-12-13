import { ApiError } from "../utils/ApiError.js";

export function validate(schema, source = "body") {
  return function validateRequest(req, res, next) {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join(".") || source,
        message: issue.message,
        code: issue.code,
      }));

      next(
        new ApiError(
          400,
          "VALIDATION_ERROR",
          "Request validation failed",
          details,
        ),
      );
      return;
    }

    req.validated = {
      ...(req.validated || {}),
      [source]: result.data,
    };
    next();
  };
}
