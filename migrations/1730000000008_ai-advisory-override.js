/**
 * Phase 6: AI advisory, score overrides
 */

exports.up = (pgm) => {
  pgm.createTable("case_ai_advisory", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("uuid_generate_v4()"),
    },
    case_id: { type: "uuid", notNull: true, references: "cases", unique: true },
    strengths: { type: "jsonb", notNull: true },
    weaknesses: { type: "jsonb", notNull: true },
    embassy_sensitivity_notes: { type: "jsonb", notNull: true },
    strategic_recommendations: { type: "jsonb", notNull: true },
    model_version: { type: "varchar(50)" },
    created_at: { type: "timestamptz", notNull: true, default: pgm.func("now()") },
  });

  pgm.createIndex("case_ai_advisory", "case_id");

  pgm.createTable("score_overrides", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("uuid_generate_v4()"),
    },
    case_id: { type: "uuid", notNull: true, references: "cases" },
    consultant_id: { type: "uuid", notNull: true, references: "users" },
    original_score: { type: "decimal(5,2)", notNull: true },
    override_score: { type: "decimal(5,2)", notNull: true },
    justification: { type: "text", notNull: true },
    created_at: { type: "timestamptz", notNull: true, default: pgm.func("now()") },
  });

  pgm.createIndex("score_overrides", "case_id");
  pgm.createIndex("score_overrides", "consultant_id");

  pgm.addColumn("cases", {
    locked_at: { type: "timestamptz" },
  });
};

exports.down = (pgm) => {
  pgm.dropColumn("cases", "locked_at");
  pgm.dropTable("score_overrides");
  pgm.dropTable("case_ai_advisory");
};
