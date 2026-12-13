import "dotenv/config";

function toPositiveInt(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback;
}

function parseOrigins(value) {
  return (value || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}

function parseBoolean(value) {
  return String(value).toLowerCase() === "true";
}

const nodeEnv = process.env.NODE_ENV || "development";
const repository = (process.env.REPOSITORY || "postgres").toLowerCase();
const isProduction = nodeEnv === "production";
const isTest = nodeEnv === "test";

if (!["postgres", "memory"].includes(repository)) {
  throw new Error(
    `REPOSITORY must be "postgres" or "memory" (received "${repository}")`,
  );
}

const jwtSecret =
  process.env.JWT_SECRET ||
  (isProduction ? "" : "taskflow-dev-only-secret-change-before-production");

if (isProduction && jwtSecret.length < 32) {
  throw new Error(
    "JWT_SECRET must be at least 32 characters in production",
  );
}

export const env = Object.freeze({
  nodeEnv,
  isProduction,
  isTest,
  port: toPositiveInt(process.env.PORT, 4000),
  corsOrigins: parseOrigins(
    process.env.CORS_ORIGINS ||
      "http://localhost:5173,http://localhost:4173",
  ),
  rateLimitWindowMs: toPositiveInt(
    process.env.RATE_LIMIT_WINDOW_MS,
    15 * 60 * 1000,
  ),
  rateLimitMax: toPositiveInt(process.env.RATE_LIMIT_MAX, 300),
  authRateLimitMax: toPositiveInt(process.env.AUTH_RATE_LIMIT_MAX, 20),
  trustProxy: process.env.TRUST_PROXY === "true",
  repository,
  databaseUrl: process.env.DATABASE_URL || "",
  databaseSsl: parseBoolean(process.env.DATABASE_SSL),
  dbPoolMax: toPositiveInt(process.env.DB_POOL_MAX, 10),
  dbAutoMigrate: parseBoolean(process.env.DB_AUTO_MIGRATE),
  dbAutoSeed: parseBoolean(process.env.DB_AUTO_SEED),
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  jwtIssuer: process.env.JWT_ISSUER || "taskflow-api",
  jwtAudience: process.env.JWT_AUDIENCE || "taskflow-web",
  bcryptRounds: isTest
    ? 4
    : Math.min(15, toPositiveInt(process.env.BCRYPT_ROUNDS, 12)),
});
