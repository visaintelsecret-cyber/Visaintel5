/**
 * Link access_links to cases for assessment flow
 */

exports.up = (pgm) => {
  pgm.addColumns("access_links", {
    case_id: { type: "uuid", references: "cases" },
  });
  pgm.createIndex("access_links", "case_id");
};

exports.down = (pgm) => {
  pgm.dropIndex("access_links", "case_id");
  pgm.dropColumns("access_links", ["case_id"]);
};
