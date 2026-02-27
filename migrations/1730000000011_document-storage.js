/**
 * Phase 8: Document storage with encryption support
 */

exports.up = (pgm) => {
  pgm.createTable("documents", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("uuid_generate_v4()"),
    },
    case_id: { type: "uuid", notNull: true, references: "cases" },
    document_type: { type: "varchar(100)", notNull: true },
    file_name: { type: "varchar(255)" },
    content_encrypted: { type: "bytea" },
    content_hash: { type: "varchar(64)" },
    mime_type: { type: "varchar(100)" },
    created_at: { type: "timestamptz", notNull: true, default: pgm.func("now()") },
  });

  pgm.createIndex("documents", "case_id");
  pgm.createIndex("documents", ["case_id", "document_type"]);
};

exports.down = (pgm) => {
  pgm.dropTable("documents");
};
