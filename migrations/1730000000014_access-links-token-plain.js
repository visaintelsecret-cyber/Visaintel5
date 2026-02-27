/**
 * Add token_plain to access_links so admin can retrieve and copy links from any device
 */

exports.up = (pgm) => {
  pgm.addColumns("access_links", {
    token_plain: { type: "text" },
  });
};

exports.down = (pgm) => {
  pgm.dropColumns("access_links", ["token_plain"]);
};
