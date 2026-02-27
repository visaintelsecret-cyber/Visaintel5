/**
 * API keys — OpenAI and other provider keys for admin configuration
 */

exports.up = (pgm) => {
  pgm.createTable("api_keys", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("uuid_generate_v4()"),
    },
    provider: { type: "varchar(50)", notNull: true, default: "openai" },
    name: { type: "varchar(255)", notNull: true },
    encrypted_key: { type: "bytea", notNull: true },
    key_preview: { type: "varchar(50)", notNull: true },
    created_by: { type: "uuid", references: "users" },
    created_at: { type: "timestamptz", notNull: true, default: pgm.func("now()") },
    last_used_at: { type: "timestamptz" },
  });

  pgm.createIndex("api_keys", "provider");
  pgm.createIndex("api_keys", "created_by");
};

exports.down = (pgm) => {
  pgm.dropTable("api_keys");
};
