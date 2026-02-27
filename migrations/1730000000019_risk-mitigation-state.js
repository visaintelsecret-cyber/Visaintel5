/**
 * Store risk mitigation checklist state per case
 */

exports.up = (pgm) => {
  pgm.createTable("risk_mitigation_state", {
    case_id: { type: "uuid", primaryKey: true, references: "cases" },
    checklist_state: { type: "jsonb", notNull: true, default: "[]" },
    updated_at: { type: "timestamptz", notNull: true, default: pgm.func("now()") },
    updated_by: { type: "uuid", references: "users" },
  });
};

exports.down = (pgm) => {
  pgm.dropTable("risk_mitigation_state");
};
