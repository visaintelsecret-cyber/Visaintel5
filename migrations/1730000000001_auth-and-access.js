/**
 * Phase 1: Auth & Access Control — applicant_tokens, access_logs
 */

exports.up = (pgm) => {
  pgm.createTable("access_logs", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("uuid_generate_v4()"),
    },
    timestamp: { type: "timestamptz", notNull: true, default: pgm.func("now()") },
    actor_id: { type: "uuid" },
    role: { type: "varchar(50)" },
    resource: { type: "varchar(255)" },
    action: { type: "varchar(100)" },
    ip: { type: "inet" },
    user_agent: { type: "text" },
    outcome: { type: "varchar(50)" },
    metadata: { type: "jsonb" },
  });

  pgm.createIndex("access_logs", "timestamp");
  pgm.createIndex("access_logs", "actor_id");

  pgm.createTable("applicant_tokens", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("uuid_generate_v4()"),
    },
    token_hash: { type: "varchar(255)", notNull: true, unique: true },
    case_id: { type: "uuid", notNull: true, references: "cases" },
    expires_at: { type: "timestamptz", notNull: true },
    used_at: { type: "timestamptz" },
    created_at: { type: "timestamptz", notNull: true, default: pgm.func("now()") },
  });

  pgm.createIndex("applicant_tokens", "token_hash");
  pgm.createIndex("applicant_tokens", "case_id");
  pgm.createIndex("applicant_tokens", "expires_at");

  pgm.createTable("refresh_tokens", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("uuid_generate_v4()"),
    },
    user_id: { type: "uuid", notNull: true, references: "users" },
    token_hash: { type: "varchar(255)", notNull: true, unique: true },
    expires_at: { type: "timestamptz", notNull: true },
    revoked_at: { type: "timestamptz" },
    created_at: { type: "timestamptz", notNull: true, default: pgm.func("now()") },
  });

  pgm.createIndex("refresh_tokens", "token_hash");
  pgm.createIndex("refresh_tokens", "user_id");
};

exports.down = (pgm) => {
  pgm.dropTable("refresh_tokens");
  pgm.dropTable("applicant_tokens");
  pgm.dropTable("access_logs");
};
