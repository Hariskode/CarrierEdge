-- Daily totals only. No people, no IDs, no form values.
CREATE TABLE IF NOT EXISTS counts (
  day    TEXT    NOT NULL,            -- YYYY-MM-DD, America/Phoenix
  metric TEXT    NOT NULL,            -- view | landing | landing_page | tool | event:<name>
  dim    TEXT    NOT NULL DEFAULT '', -- page path, source, tool or section name
  n      INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, metric, dim)
);
