CREATE TABLE cameras (
  id TEXT PRIMARY KEY NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  revision INTEGER NOT NULL DEFAULT 1,
  data TEXT NOT NULL CHECK(json_valid(data) AND json_extract(data, '$.id') = id AND json_extract(data, '$.slug') = slug)
);
CREATE TABLE media (
  id TEXT PRIMARY KEY NOT NULL,
  camera_id TEXT NOT NULL REFERENCES cameras(id) ON DELETE CASCADE,
  full BLOB NOT NULL,
  thumb BLOB NOT NULL
);
CREATE INDEX media_owner ON media(camera_id);
CREATE TABLE admin_key (id INTEGER PRIMARY KEY CHECK(id=1), digest TEXT NOT NULL);
CREATE TABLE sessions (digest TEXT PRIMARY KEY, expires INTEGER NOT NULL);
CREATE TRIGGER revoke_sessions AFTER UPDATE ON admin_key BEGIN
  DELETE FROM sessions;
END;
