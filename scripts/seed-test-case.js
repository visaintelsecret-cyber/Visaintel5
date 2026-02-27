#!/usr/bin/env node
/**
 * Seed a test case for development (intake_pending)
 * Usage: node scripts/seed-test-case.js
 */

require("dotenv").config();
const { Pool } = require("pg");

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function main() {
  const result = await pool.query(
    `INSERT INTO cases (status) VALUES ('intake_pending') RETURNING id`
  );
  console.log("Created case:", result.rows[0].id);
  await pool.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
