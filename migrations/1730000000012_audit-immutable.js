/**
 * Phase 8: Enforce audit log immutability (trigger to block delete/update)
 */

exports.up = (pgm) => {
  pgm.sql(`
    CREATE OR REPLACE FUNCTION prevent_audit_modification()
    RETURNS TRIGGER AS $$
    BEGIN
      RAISE EXCEPTION 'Audit logs are immutable; delete/update not allowed';
    END;
    $$ LANGUAGE plpgsql;

    CREATE TRIGGER audit_logs_immutable
      BEFORE UPDATE OR DELETE ON audit_logs
      FOR EACH ROW EXECUTE FUNCTION prevent_audit_modification();

    CREATE TRIGGER access_logs_immutable
      BEFORE UPDATE OR DELETE ON access_logs
      FOR EACH ROW EXECUTE FUNCTION prevent_audit_modification();
  `);
};

exports.down = (pgm) => {
  pgm.sql(`
    DROP TRIGGER IF EXISTS audit_logs_immutable ON audit_logs;
    DROP TRIGGER IF EXISTS access_logs_immutable ON access_logs;
    DROP FUNCTION IF EXISTS prevent_audit_modification();
  `);
};
