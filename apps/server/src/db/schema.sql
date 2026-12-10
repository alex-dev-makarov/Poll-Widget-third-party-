CREATE TABLE IF NOT EXISTS polls (
  id           text PRIMARY KEY,
  question     text NOT NULL,
  last_updated timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS poll_options (
  poll_id  text NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
  id       text NOT NULL,
  label    text NOT NULL,
  posпшеition int  NOT NULL,
  PRIMARY KEY (poll_id, id)
);

CREATE TABLE IF NOT EXISTS votes (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id    text NOT NULL,
  option_id  text NOT NULL,
  user_id    text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (poll_id, option_id) REFERENCES poll_options (poll_id, id) ON DELETE CASCADE,
  UNIQUE (user_id, poll_id, option_id)
);

CREATE INDEX IF NOT EXISTS votes_poll_idx ON votes (poll_id, option_id);
