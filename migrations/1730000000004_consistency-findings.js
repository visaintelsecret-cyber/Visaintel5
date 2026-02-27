/**
 * Phase 3: Consistency findings table
 */

exports.up = (pgm) => {
  pgm.createType("consistency_severity", ["minor", "material", "high"]);

  pgm.createTable("consistency_findings", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("uuid_generate_v4()"),
    },
    case_id: { type: "uuid", notNull: true, references: "cases" },
    check_type: { type: "varchar(100)", notNull: true },
    severity: { type: "consistency_severity", notNull: true },
    description: { type: "text" },
    metadata: { type: "jsonb" },
    resolved_at: { type: "timestamptz" },
    created_at: { type: "timestamptz", notNull: true, default: pgm.func("now()") },
  });

  pgm.createIndex("consistency_findings", "case_id");
  pgm.createIndex("consistency_findings", ["case_id", "resolved_at"]);
};

exports.down = (pgm) => {
  pgm.dropTable("consistency_findings");
  pgm.dropType("consistency_severity");
};
