/**
 * Phase 5: Red flag library and case_red_flags
 */

exports.up = (pgm) => {
  pgm.createTable("red_flag_library", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("uuid_generate_v4()"),
    },
    flag_id: { type: "varchar(100)", notNull: true, unique: true },
    severity_weight: { type: "decimal(5,2)", notNull: true },
    embassy_sensitivity_modifier: { type: "jsonb", notNull: true },
    activation_rule: { type: "jsonb", notNull: true },
    description: { type: "text" },
  });

  pgm.createTable("case_red_flags", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("uuid_generate_v4()"),
    },
    case_id: { type: "uuid", notNull: true, references: "cases" },
    flag_id: { type: "varchar(100)", notNull: true },
    severity_weight: { type: "decimal(5,2)", notNull: true },
    deduction_applied: { type: "decimal(5,2)", notNull: true },
    triggered_at: { type: "timestamptz", notNull: true, default: pgm.func("now()") },
  });

  pgm.createIndex("case_red_flags", "case_id");
  pgm.addConstraint("case_red_flags", "case_red_flags_case_flag_unique", {
    unique: ["case_id", "flag_id"],
  });

  pgm.sql(`
    INSERT INTO red_flag_library (flag_id, severity_weight, embassy_sensitivity_modifier, activation_rule, description)
    VALUES
      ('sudden_unexplained_deposits', 15, '{"default": 1}'::jsonb, '{"field": "placeholder"}'::jsonb, 'Sudden unexplained deposits in bank statement'),
      ('weak_travel_progression', 10, '{"default": 1}'::jsonb, '{"field": "placeholder"}'::jsonb, 'Weak or inconsistent travel history progression'),
      ('repetitive_short_term_refusals', 20, '{"default": 1}'::jsonb, '{"field": "placeholder"}'::jsonb, 'Multiple previous visa refusals'),
      ('unverified_sponsor', 12, '{"default": 1}'::jsonb, '{"field": "placeholder"}'::jsonb, 'Sponsor capacity not verified'),
      ('insufficient_home_ties', 15, '{"default": 1}'::jsonb, '{"field": "placeholder"}'::jsonb, 'Insufficient employment tenure or home-country ties')
  `);
};

exports.down = (pgm) => {
  pgm.dropTable("case_red_flags");
  pgm.dropTable("red_flag_library");
};
