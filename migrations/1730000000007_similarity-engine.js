/**
 * Phase 5: Similarity engine - case embeddings and cluster centroids
 */

exports.up = (pgm) => {
  pgm.createTable("case_embeddings", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("uuid_generate_v4()"),
    },
    case_id: { type: "uuid", notNull: true, references: "cases", unique: true },
    embedding: { type: "jsonb", notNull: true },
    created_at: { type: "timestamptz", notNull: true, default: pgm.func("now()") },
  });

  pgm.createIndex("case_embeddings", "case_id");

  pgm.createTable("similarity_clusters", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("uuid_generate_v4()"),
    },
    cluster_type: { type: "varchar(50)", notNull: true },
    centroid: { type: "jsonb", notNull: true },
    case_count: { type: "integer", notNull: true, default: 0 },
    updated_at: { type: "timestamptz", notNull: true, default: pgm.func("now()") },
  });

  pgm.createIndex("similarity_clusters", "cluster_type", { unique: true });
};

exports.down = (pgm) => {
  pgm.dropTable("similarity_clusters");
  pgm.dropTable("case_embeddings");
};
