/**
 * Access links — secure credential links for Access Control Terminal
 */

exports.up = (pgm) => {
  pgm.createTable("access_links", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("uuid_generate_v4()"),
    },
    token_hash: { type: "varchar(255)", notNull: true, unique: true },
    recipient_name: { type: "varchar(255)", notNull: true },
    access_level: { type: "varchar(50)", notNull: true },
    permissions: { type: "jsonb", notNull: true, default: "[]" },
    expires_at: { type: "timestamptz", notNull: true },
    revoked_at: { type: "timestamptz" },
    created_by: { type: "uuid", references: "users" },
    created_at: { type: "timestamptz", notNull: true, default: pgm.func("now()") },
  });

  pgm.createIndex("access_links", "token_hash");
  pgm.createIndex("access_links", "expires_at");
  pgm.createIndex("access_links", "created_by");
};

exports.down = (pgm) => {
  pgm.dropTable("access_links");
};
