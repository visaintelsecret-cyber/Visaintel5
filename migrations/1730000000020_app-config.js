/**
 * App config — key-value store for API config page (webhook URL, sliders, toggles)
 */

exports.up = (pgm) => {
  pgm.createTable("app_config", {
    key: { type: "varchar(128)", primaryKey: true },
    value: { type: "jsonb", notNull: true },
    updated_at: { type: "timestamptz", notNull: true, default: pgm.func("now()") },
  });
};

exports.down = (pgm) => {
  pgm.dropTable("app_config");
};
