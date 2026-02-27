/**
 * Seed: Create initial admin user for development (password: admin123)
 * Run only in development or remove before production deploy.
 */

const bcrypt = require("bcrypt");

exports.up = async (pgm) => {
  const passwordHash = await bcrypt.hash("admin123", 10);

  await pgm.db.query(
    `INSERT INTO users (email, password_hash, role)
     VALUES ($1, $2, $3)
     ON CONFLICT (email) DO NOTHING`,
    ["admin@visaintel.local", passwordHash, "admin"]
  );
};

exports.down = async (pgm) => {
  await pgm.db.query(`DELETE FROM users WHERE email = 'admin@visaintel.local'`);
};
