/**
 * Phase 6: Outcome logging triggers - prediction delta, consultant tracking
 */

exports.up = (pgm) => {
  pgm.addColumn("outcome_logs", {
    predicted_score: { type: "decimal(5,2)" },
    prediction_delta: { type: "decimal(5,2)" },
    consultant_id: { type: "uuid", references: "users" },
  });
};

exports.down = (pgm) => {
  pgm.dropColumn("outcome_logs", "consultant_id");
  pgm.dropColumn("outcome_logs", "prediction_delta");
  pgm.dropColumn("outcome_logs", "predicted_score");
};
