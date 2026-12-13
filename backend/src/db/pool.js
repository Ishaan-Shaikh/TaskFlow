import pg from "pg";
import { env } from "../config/env.js";

export function createPool(overrides = {}) {
  const connectionString = overrides.connectionString ?? env.databaseUrl;
  const useSsl = overrides.ssl ?? env.databaseSsl;

  const config = {
    max: overrides.max ?? env.dbPoolMax,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
    application_name: "taskflow-api",
  };

  if (connectionString) config.connectionString = connectionString;
  if (useSsl) config.ssl = { rejectUnauthorized: false };

  const pool = new pg.Pool(config);

  pool.on("error", (error) => {
    console.error("Unexpected PostgreSQL pool error", error);
  });

  return pool;
}

export const pool = createPool();
