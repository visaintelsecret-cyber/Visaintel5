/**
 * Phase 7: Consultant bias metrics, drift alerts
 */

exports.up = (pgm) => {
  pgm.createTable("drift_alerts", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("uuid_generate_v4()"),
    },
    alert_type: { type: "varchar(100)", notNull: true },
    severity: { type: "varchar(20)", notNull: true },
    description: { type: "text" },
    metadata: { type: "jsonb" },
    created_at: { type: "timestamptz", notNull: true, default: pgm.func("now()") },
  });

  pgm.createIndex("drift_alerts", "created_at");
  pgm.createIndex("drift_alerts", "alert_type");
};

exports.down = (pgm) => {
  pgm.dropTable("drift_alerts");
};
