import { DAYS, localISODate, startOfWeekISO } from "../constants/days";

// All functions take the shared connection from useSQLiteContext().

// ---------- Weekly program ----------

export async function getWeekSummary(db) {
  const weekStart = startOfWeekISO();
  const [exercises, lastLogged, thisWeek] = await Promise.all([
    db.getAllAsync("SELECT day, name FROM day_exercises ORDER BY day, position, id"),
    db.getAllAsync("SELECT day, MAX(performed_on) AS last FROM sessions GROUP BY day"),
    db.getAllAsync("SELECT DISTINCT day, performed_on FROM sessions WHERE performed_on >= ?", [weekStart]),
  ]);
  const today = localISODate();
  return DAYS.map((name, day) => {
    const names = exercises.filter((e) => e.day === day).map((e) => e.name);
    const week = thisWeek.filter((s) => s.day === day);
    return {
      day,
      name,
      exerciseNames: names,
      count: names.length,
      lastLogged: lastLogged.find((r) => r.day === day)?.last ?? null,
      loggedThisWeek: week.length > 0,
      loggedToday: week.some((s) => s.performed_on === today),
    };
  });
}

export function getDayExercises(db, day) {
  return db.getAllAsync("SELECT * FROM day_exercises WHERE day = ? ORDER BY position, id", [day]);
}

export function getExercise(db, id) {
  return db.getFirstAsync("SELECT * FROM day_exercises WHERE id = ?", [id]);
}

export function addExercise(db, { day, name, targetSets, targetReps }) {
  return db.runAsync(
    `INSERT INTO day_exercises (day, name, target_sets, target_reps, position)
     VALUES (?, ?, ?, ?, (SELECT COALESCE(MAX(position) + 1, 0) FROM day_exercises WHERE day = ?))`,
    [day, name, targetSets, targetReps, day]
  );
}

export function updateExercise(db, id, { name, targetSets, targetReps }) {
  return db.runAsync(
    "UPDATE day_exercises SET name = ?, target_sets = ?, target_reps = ? WHERE id = ?",
    [name, targetSets, targetReps, id]
  );
}

export function deleteExercise(db, id) {
  return db.runAsync("DELETE FROM day_exercises WHERE id = ?", [id]);
}

// Every exercise name used anywhere (program or history), case-insensitively unique, A–Z.
export async function getKnownExerciseNames(db) {
  const rows = await db.getAllAsync(
    `SELECT name FROM day_exercises
     UNION ALL
     SELECT exercise_name AS name FROM set_logs`
  );
  const byKey = new Map();
  for (const { name } of rows) {
    const key = name.trim().toLowerCase();
    if (!byKey.has(key)) byKey.set(key, name.trim());
  }
  return [...byKey.values()].sort((a, b) => a.localeCompare(b));
}

// ---------- Logged sessions ----------

// The sets from the most recent session that included this exercise.
export function getLastSetsByName(db, name) {
  return db.getAllAsync(
    `SELECT set_number, weight, reps FROM set_logs
     WHERE exercise_name = ? COLLATE NOCASE
       AND session_id = (
         SELECT s.id FROM sessions s
         JOIN set_logs l ON l.session_id = s.id
         WHERE l.exercise_name = ? COLLATE NOCASE
         ORDER BY s.performed_on DESC, s.id DESC
         LIMIT 1
       )
     ORDER BY set_number`,
    [name, name]
  );
}

/**
 * entries: [{ name, sets: [{ weight: number, reps: number }] }], already validated.
 * Saves the session, its sets, and clears the in-progress workout in one exclusive
 * transaction (so a pending draft write can't sneak in). Returns the new session id.
 */
export async function saveSession(db, { day, performedOn, durationSec, entries }) {
  let sessionId;
  await db.withExclusiveTransactionAsync(async (txn) => {
    const result = await txn.runAsync(
      "INSERT INTO sessions (day, performed_on, duration_sec) VALUES (?, ?, ?)",
      [day, performedOn, durationSec ?? null]
    );
    sessionId = result.lastInsertRowId;
    for (const entry of entries) {
      for (const [i, set] of entry.sets.entries()) {
        await txn.runAsync(
          `INSERT INTO set_logs (session_id, exercise_name, set_number, weight, reps)
           VALUES (?, ?, ?, ?, ?)`,
          [sessionId, entry.name, i + 1, set.weight, set.reps]
        );
      }
    }
    await txn.runAsync("DELETE FROM active_workout");
  });
  return sessionId;
}

const SESSION_STATS_SQL = `
  SELECT s.id, s.day, s.performed_on, s.duration_sec,
         COUNT(l.id) AS set_count,
         COUNT(DISTINCT LOWER(l.exercise_name)) AS exercise_count,
         COALESCE(SUM(l.weight * l.reps), 0) AS volume
  FROM sessions s
  LEFT JOIN set_logs l ON l.session_id = s.id`;

// Every session, newest first, with totals.
export function getSessionList(db) {
  return db.getAllAsync(
    `${SESSION_STATS_SQL}
     GROUP BY s.id
     ORDER BY s.performed_on DESC, s.id DESC`
  );
}

export function getRecentSessions(db, day, limit = 5) {
  return db.getAllAsync(
    `${SESSION_STATS_SQL}
     WHERE s.day = ?
     GROUP BY s.id
     ORDER BY s.performed_on DESC, s.id DESC
     LIMIT ?`,
    [day, limit]
  );
}

// One session with its sets grouped by exercise (in the order they were logged).
export async function getSession(db, id) {
  const [session, sets] = await Promise.all([
    db.getFirstAsync(`${SESSION_STATS_SQL} WHERE s.id = ? GROUP BY s.id`, [id]),
    db.getAllAsync(
      "SELECT exercise_name, set_number, weight, reps FROM set_logs WHERE session_id = ? ORDER BY id",
      [id]
    ),
  ]);
  if (!session) return null;
  const exercises = [];
  for (const s of sets) {
    let ex = exercises.find((e) => e.name.toLowerCase() === s.exercise_name.toLowerCase());
    if (!ex) {
      ex = { name: s.exercise_name, sets: [] };
      exercises.push(ex);
    }
    ex.sets.push({ setNumber: s.set_number, weight: s.weight, reps: s.reps });
  }
  return { ...session, exercises };
}

export function deleteSession(db, id) {
  return db.runAsync("DELETE FROM sessions WHERE id = ?", [id]);
}

// Every logged set in chronological order. Feeds PR detection and progress charts.
export function getAllSetsChrono(db) {
  return db.getAllAsync(
    `SELECT l.session_id, s.day, s.performed_on, l.exercise_name, l.set_number, l.weight, l.reps
     FROM set_logs l
     JOIN sessions s ON s.id = l.session_id
     ORDER BY s.performed_on, s.id, l.set_number`
  );
}

// ---------- Workout in progress ----------

export async function getActiveWorkout(db) {
  const row = await db.getFirstAsync("SELECT day, data FROM active_workout WHERE id = 1");
  if (!row) return null;
  try {
    return { day: row.day, ...JSON.parse(row.data) };
  } catch {
    return null; // corrupt draft: treat as none
  }
}

export function saveActiveWorkout(db, day, data) {
  return db.runAsync(
    `INSERT INTO active_workout (id, day, data, updated_at) VALUES (1, ?, ?, DATETIME('now'))
     ON CONFLICT(id) DO UPDATE SET day = excluded.day, data = excluded.data, updated_at = excluded.updated_at`,
    [day, JSON.stringify(data)]
  );
}

export function clearActiveWorkout(db) {
  return db.runAsync("DELETE FROM active_workout");
}

// ---------- Settings ----------

export async function getSetting(db, key, fallback) {
  const row = await db.getFirstAsync("SELECT value FROM settings WHERE key = ?", [key]);
  return row ? row.value : fallback;
}

export function setSetting(db, key, value) {
  return db.runAsync(
    "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    [key, String(value)]
  );
}
