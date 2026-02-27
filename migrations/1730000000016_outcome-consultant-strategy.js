/**
 * Add consultant_strategy to outcome_logs — consultant final strategy before embassy outcome
 * Feeds back into internal dataset for learning (AI Risk Score + Consultant Strategy + Embassy Outcome)
 */

exports.up = (pgm) => {
  pgm.addColumns("outcome_logs", {
    consultant_strategy: { type: "text" },
  });
};

exports.down = (pgm) => {
  pgm.dropColumns("outcome_logs", ["consultant_strategy"]);
};
