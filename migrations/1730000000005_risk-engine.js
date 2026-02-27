/**
 * Phase 4: Model versions, case scores
 */

exports.up = (pgm) => {
  pgm.createTable("model_versions", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("uuid_generate_v4()"),
    },
    version_id: { type: "varchar(50)", notNull: true, unique: true },
    weight_structure: { type: "jsonb", notNull: true },
    multiplier_set: { type: "jsonb", notNull: true },
    release_date: { type: "timestamptz", notNull: true, default: pgm.func("now()") },
    accuracy_snapshot: { type: "jsonb" },
  });

  pgm.createTable("case_scores", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("uuid_generate_v4()"),
    },
    case_id: { type: "uuid", notNull: true, references: "cases" },
    model_version_id: { type: "uuid", notNull: true, references: "model_versions" },
    risk_score: { type: "decimal(5,2)", notNull: true },
    risk_band: { type: "varchar(50)", notNull: true },
    sub_scores: { type: "jsonb", notNull: true },
    confidence_index: { type: "varchar(20)", notNull: true },
    embassy_multiplier: { type: "decimal(4,2)", notNull: true, default: 1 },
    embassy_adjusted_score: { type: "decimal(5,2)", notNull: true },
    red_flag_deductions: { type: "decimal(5,2)", notNull: true, default: 0 },
    created_at: { type: "timestamptz", notNull: true, default: pgm.func("now()") },
  });

  pgm.createIndex("case_scores", "case_id");
  pgm.createConstraint("case_scores", "case_scores_case_id_unique", { unique: ["case_id"] });

  pgm.sql(`
    INSERT INTO model_versions (version_id, weight_structure, multiplier_set)
    VALUES (
      'v1.0',
      '{"financial": 0.30, "travel": 0.20, "home_ties": 0.20, "documentation": 0.15}'::jsonb,
      '{"default": 1.0}'::jsonb
    )
  `);
};

exports.down = (pgm) => {
  pgm.dropTable("case_scores");
  pgm.dropTable("model_versions");
};
