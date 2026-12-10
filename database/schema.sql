CREATE TABLE IF NOT EXISTS keepsakes (
  slug text PRIMARY KEY,
  token_hash text NOT NULL,
  recipient text NOT NULL,
  message text NOT NULL,
  reveal boolean NOT NULL,
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz
);
CREATE INDEX IF NOT EXISTS keepsakes_expires_at ON keepsakes(expires_at);
