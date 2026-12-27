-- 0014_v10_weather.sql · v10（D-048）：diary「心情」改为「天气」——diaries 表重建换列名与 CHECK
-- SQLite 不支持 ALTER TABLE ... RENAME COLUMN 时改写既有 CHECK 约束，故重建 diaries 表并保留全部旧数据：
-- 旧 mood 五档映射到新 weather 五档（happy→sunny / calm→cloudy / tired→overcast / low→rain / excited→sunny）。
-- 0000–0013 保持原样不动。

CREATE TABLE diaries_new (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  title      TEXT    NOT NULL,
  date       TEXT    NOT NULL CHECK (date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  content    TEXT    NOT NULL,
  weather    TEXT    NOT NULL DEFAULT 'sunny'
             CHECK (weather IN ('sunny', 'cloudy', 'overcast', 'rain', 'windy')),
  slug       TEXT    NOT NULL UNIQUE
             CHECK (slug GLOB '[a-z0-9]*' AND slug NOT GLOB '*[^a-z0-9-]*'),
  published  INTEGER NOT NULL DEFAULT 0 CHECK (published IN (0, 1)),
  created_at TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  user_id    INTEGER REFERENCES users(id) ON DELETE CASCADE,
  is_public  INTEGER NOT NULL DEFAULT 0
);

INSERT INTO diaries_new (id, title, date, content, weather, slug, published, created_at, user_id, is_public)
SELECT id, title, date, content,
       CASE mood
         WHEN 'happy' THEN 'sunny'
         WHEN 'calm' THEN 'cloudy'
         WHEN 'tired' THEN 'overcast'
         WHEN 'low' THEN 'rain'
         WHEN 'excited' THEN 'sunny'
         ELSE 'sunny'
       END,
       slug, published, created_at, user_id, is_public
FROM diaries;

DROP TABLE diaries;
ALTER TABLE diaries_new RENAME TO diaries;

CREATE INDEX IF NOT EXISTS idx_diaries_published ON diaries (published);
CREATE INDEX IF NOT EXISTS idx_diaries_date      ON diaries (date);
CREATE INDEX IF NOT EXISTS idx_diaries_owner     ON diaries (user_id);
CREATE INDEX IF NOT EXISTS idx_diaries_public    ON diaries (published, is_public);
