require("dotenv").config();

const url =
  process.env.DATABASE_URL ?? "postgres://visaintel:visaintel@localhost:5432/visaintel";
const isRender = url.includes("render.com") || url.includes("dpg-");

// node-pg-migrate reads "url" from config. Render Postgres requires SSL (self-signed cert).
const connectionConfig = isRender
  ? { connectionString: url, ssl: { rejectUnauthorized: false } }
  : url;

module.exports = {
  url: connectionConfig,
  dir: "migrations",
  direction: "up",
  migrationsTable: "pgmigrations",
};
