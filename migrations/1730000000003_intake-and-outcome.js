/**
 * Phase 2: Intake data structure, outcome_logs (for archive gate)
 */

exports.up = (pgm) => {
  pgm.createTable("intake_raw_snapshots", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("uuid_generate_v4()"),
    },
    case_id: { type: "uuid", notNull: true, references: "cases" },
    raw_json: { type: "jsonb", notNull: true },
    hash: { type: "varchar(64)", notNull: true },
    created_at: { type: "timestamptz", notNull: true, default: pgm.func("now()") },
  });

  pgm.createIndex("intake_raw_snapshots", "case_id");

  pgm.createTable("intake_processed", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("uuid_generate_v4()"),
    },
    case_id: { type: "uuid", notNull: true, references: "cases" },
    raw_snapshot_id: { type: "uuid", references: "intake_raw_snapshots" },
    identity: { type: "jsonb" },
    travel: { type: "jsonb" },
    financial: { type: "jsonb" },
    home_ties: { type: "jsonb" },
    documents: { type: "jsonb" },
    created_at: { type: "timestamptz", notNull: true, default: pgm.func("now()") },
    updated_at: { type: "timestamptz", notNull: true, default: pgm.func("now()") },
  });

  pgm.createIndex("intake_processed", "case_id");

  pgm.createTable("outcome_logs", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("uuid_generate_v4()"),
    },
    case_id: { type: "uuid", notNull: true, references: "cases", unique: true },
    embassy_decision: { type: "varchar(50)", notNull: true },
    refusal_code: { type: "varchar(100)" },
    processing_duration_days: { type: "integer" },
    documentation_strength_grade: { type: "varchar(50)" },
    created_at: { type: "timestamptz", notNull: true, default: pgm.func("now()") },
  });

  pgm.createIndex("outcome_logs", "case_id");

  pgm.createTable("case_assignments", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("uuid_generate_v4()"),
    },
    case_id: { type: "uuid", notNull: true, references: "cases" },
    consultant_id: { type: "uuid", notNull: true, references: "users" },
    created_at: { type: "timestamptz", notNull: true, default: pgm.func("now()") },
  });

  pgm.createIndex("case_assignments", ["case_id", "consultant_id"], { unique: true });
};

exports.down = (pgm) => {
  pgm.dropTable("case_assignments");
  pgm.dropTable("outcome_logs");
  pgm.dropTable("intake_processed");
  pgm.dropTable("intake_raw_snapshots");
};
