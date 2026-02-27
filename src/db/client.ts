import pg from "pg";
import { config } from "../config.js";

const pool = new pg.Pool({
  connectionString: config.databaseUrl,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
  ssl: config.databaseSsl ? { rejectUnauthorized: true } : false,
});

pool.on("error", (err) => {
  console.error("Unexpected database pool error:", err);
});

export async function query<T extends pg.QueryResultRow = pg.QueryResultRow>(
  text: string,
  params?: unknown[]
): Promise<pg.QueryResult<T>> {
  const start = Date.now();
  try {
    const result = await pool.query<T>(text, params);
    const duration = Date.now() - start;
    if (config.nodeEnv === "development" && duration > 100) {
      console.debug("Slow query", { text: text.slice(0, 80), duration });
    }
    return result;
  } catch (err) {
    console.error("Query error", { text: text.slice(0, 80), err });
    throw err;
  }
}

export async function getClient(): Promise<pg.PoolClient> {
  return pool.connect();
}

export { pool };
