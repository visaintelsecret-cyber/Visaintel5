/**
 * Training ingestions — URL, API, PDF, DOC with metadata tags
 * Tag by: country, visa_type, effective_date, source_reliability for version control
 */

exports.up = (pgm) => {
  pgm.createTable("training_ingestions", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("uuid_generate_v4()"),
    },
    source_type: { type: "varchar(50)", notNull: true }, // url, pdf, doc, api
    source_url: { type: "text" },
    internal_label: { type: "varchar(255)" },
    country: { type: "varchar(100)" },
    visa_type: { type: "varchar(100)" },
    effective_date: { type: "date" },
    source_reliability: { type: "varchar(50)" }, // high, medium, low
    content_hash: { type: "varchar(64)" },
    status: { type: "varchar(50)", notNull: true, default: "pending" }, // pending, processing, completed, failed
    created_at: { type: "timestamptz", notNull: true, default: pgm.func("now()") },
    completed_at: { type: "timestamptz" },
  });

  pgm.createIndex("training_ingestions", "country");
  pgm.createIndex("training_ingestions", "visa_type");
  pgm.createIndex("training_ingestions", "effective_date");
  pgm.createIndex("training_ingestions", "source_reliability");
  pgm.createIndex("training_ingestions", "status");
};

exports.down = (pgm) => {
  pgm.dropTable("training_ingestions");
};
