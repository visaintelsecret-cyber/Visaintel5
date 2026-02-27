/**
 * Phase 0: Initial schema — users, cases, audit_logs
 */

exports.up = (pgm) => {
  pgm.createExtension("uuid-ossp", { ifNotExists: true });

  pgm.createType("user_role", ["applicant", "consultant", "senior", "admin"]);
  pgm.createType("case_status", [
    "intake_pending",
    "scoring_complete",
    "advisory_generated",
    "submitted_to_embassy",
    "decision_logged",
    "archived",
  ]);

  pgm.createTable("users", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("uuid_generate_v4()"),
    },
    email: { type: "varchar(255)", notNull: true, unique: true },
    password_hash: { type: "varchar(255)" },
    role: { type: "user_role", notNull: true },
    created_at: { type: "timestamptz", notNull: true, default: pgm.func("now()") },
    updated_at: { type: "timestamptz", notNull: true, default: pgm.func("now()") },
  });

  pgm.createTable("cases", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("uuid_generate_v4()"),
    },
    status: {
      type: "case_status",
      notNull: true,
      default: "intake_pending",
    },
    created_at: { type: "timestamptz", notNull: true, default: pgm.func("now()") },
    updated_at: { type: "timestamptz", notNull: true, default: pgm.func("now()") },
  });

  pgm.createTable("audit_logs", {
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

  pgm.createIndex("audit_logs", "timestamp");
  pgm.createIndex("audit_logs", "actor_id");
  pgm.createIndex("cases", "status");
};

exports.down = (pgm) => {
  pgm.dropTable("audit_logs");
  pgm.dropTable("cases");
  pgm.dropTable("users");
  pgm.dropType("case_status");
  pgm.dropType("user_role");
  pgm.dropExtension("uuid-ossp");
};
