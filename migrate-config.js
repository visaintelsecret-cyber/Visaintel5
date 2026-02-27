require("dotenv").config();

module.exports = {
  databaseUrl: process.env.DATABASE_URL ?? "postgres://visaintel:visaintel@localhost:5432/visaintel",
  dir: "migrations",
  direction: "up",
  migrationsTable: "pgmigrations",
};
