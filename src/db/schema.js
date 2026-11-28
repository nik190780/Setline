// Each step upgrades the database by one version. Steps run in a transaction together with
// the user_version bump, so a failure leaves the database at the previous version.
const MIGRATIONS = [
  // 0 -> 1: fresh start. Drop the tables from the old "named workouts" design.
  `
  DROP TABLE IF EXISTS workoutWeights;
  DROP TABLE IF EXISTS exercises;
  DROP TABLE IF EXISTS workouts;

  -- The weekly program: each weekday (0 = Monday) has its own exercises.
  CREATE TABLE day_exercises (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    day INTEGER NOT NULL CHECK (day BETWEEN 0 AND 6),
    name TEXT NOT NULL,
    target_sets INTEGER NOT NULL,
    target_reps INTEGER NOT NULL,
    position INTEGER NOT NULL DEFAULT 0
  );
  CREATE INDEX idx_day_exercises_day ON day_exercises(day, position);

  -- One row per logged workout.
  CREATE TABLE sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    day INTEGER NOT NULL CHECK (day BETWEEN 0 AND 6),
    performed_on TEXT NOT NULL DEFAULT (DATE('now', 'localtime'))
  );
  CREATE INDEX idx_sessions_day ON sessions(day, performed_on);

  -- The sets actually done. Keyed by exercise name so history survives
  -- program edits and is shared when the same exercise is on several days.
  CREATE TABLE set_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id INTEGER NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    exercise_name TEXT NOT NULL,
    set_number INTEGER NOT NULL,
    weight REAL NOT NULL,
    reps INTEGER NOT NULL
  );
  CREATE INDEX idx_set_logs_name ON set_logs(exercise_name COLLATE NOCASE);
  CREATE INDEX idx_set_logs_session ON set_logs(session_id);
  `,

  // 1 -> 2: non-destructive, keeps everything logged with v1.
  `
  ALTER TABLE sessions ADD COLUMN duration_sec INTEGER;

  -- The single workout currently in progress (restored if the app closes mid-workout).
  CREATE TABLE active_workout (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    day INTEGER NOT NULL CHECK (day BETWEEN 0 AND 6),
    data TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT (DATETIME('now'))
  );

  CREATE TABLE settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
  `,
];

// Runs once per app launch (SQLiteProvider onInit) before any screen renders.
export async function migrate(db) {
  await db.execAsync("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");

  const row = await db.getFirstAsync("PRAGMA user_version");
  let version = row?.user_version ?? 0;

  while (version < MIGRATIONS.length) {
    await db.execAsync("BEGIN");
    try {
      await db.execAsync(MIGRATIONS[version]);
      await db.execAsync(`PRAGMA user_version = ${version + 1}`);
      await db.execAsync("COMMIT");
    } catch (e) {
      await db.execAsync("ROLLBACK");
      throw e;
    }
    version += 1;
  }
}
