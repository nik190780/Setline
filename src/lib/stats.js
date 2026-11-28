// Pure helpers for workout maths and formatting (no React / DB imports, so they're easy to test).

// Estimated one-rep max (Epley). A single rep is the weight itself.
export function e1rm(weight, reps) {
  if (!weight || !reps) return 0;
  return reps === 1 ? weight : weight * (1 + reps / 30);
}

// Heaviest set; ties broken by more reps.
export function bestSet(sets) {
  if (!sets?.length) return null;
  return sets.reduce((best, s) =>
    s.weight > best.weight || (s.weight === best.weight && s.reps > best.reps) ? s : best
  );
}

export function volume(sets) {
  return (sets ?? []).reduce((sum, s) => sum + s.weight * s.reps, 0);
}

export function formatWeight(w) {
  if (w === null || w === undefined || Number.isNaN(w)) return "–";
  return String(Math.round(w * 10) / 10);
}

export function formatVolume(v) {
  if (v >= 100000) return `${Math.round(v / 1000)}k`;
  return Math.round(v).toLocaleString("en-US");
}

// Text-field parsing for logged sets. Return null when invalid.
export function parseWeightInput(text) {
  const t = String(text ?? "").trim().replace(",", ".");
  if (t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

export function parseRepsInput(text) {
  const t = String(text ?? "").trim();
  if (t === "") return null;
  const n = Number(t);
  return Number.isInteger(n) && n >= 1 ? n : null;
}

// 0:45, 12:03, 1:02:09
export function formatClock(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
}

// "45 min", "1 h 12 min"
export function formatDuration(totalSeconds) {
  if (!totalSeconds) return "–";
  const mins = Math.max(1, Math.round(totalSeconds / 60));
  if (mins < 60) return `${mins} min`;
  return `${Math.floor(mins / 60)} h ${mins % 60} min`;
}

const nameKey = (name) => name.trim().toLowerCase();

/**
 * Walks every logged set in chronological order and works out personal records.
 * rows: [{ session_id, performed_on, exercise_name, weight, reps }] sorted by
 *       performed_on, session_id, set_number (getAllSetsChrono()).
 * Returns Map<sessionId, Map<exerciseKey, { weightPR, e1rmPR, firstLog, best }>>
 * An exercise's first-ever session is a "first log", not a PR.
 */
export function computePRs(rows) {
  const bestSoFar = new Map(); // exerciseKey -> { weight, e1rm }
  const result = new Map();

  // Group sets by session + exercise, keeping chronological order of sessions.
  const groups = [];
  const index = new Map();
  for (const r of rows) {
    const key = `${r.session_id}|${nameKey(r.exercise_name)}`;
    let g = index.get(key);
    if (!g) {
      g = { sessionId: r.session_id, exKey: nameKey(r.exercise_name), sets: [] };
      index.set(key, g);
      groups.push(g);
    }
    g.sets.push({ weight: r.weight, reps: r.reps });
  }

  for (const g of groups) {
    const top = bestSet(g.sets);
    const topE1rm = Math.max(...g.sets.map((s) => e1rm(s.weight, s.reps)));
    const prev = bestSoFar.get(g.exKey);
    const info = {
      firstLog: !prev,
      weightPR: !!prev && top.weight > prev.weight,
      e1rmPR: !!prev && topE1rm > prev.e1rm + 1e-9,
      best: top,
    };
    bestSoFar.set(g.exKey, {
      weight: Math.max(prev?.weight ?? 0, top.weight),
      e1rm: Math.max(prev?.e1rm ?? 0, topE1rm),
    });
    if (!result.has(g.sessionId)) result.set(g.sessionId, new Map());
    result.get(g.sessionId).set(g.exKey, info);
  }
  return result;
}

/**
 * Groups chronological set rows by exercise.
 * Returns [{ key, name, sessions: [{ sessionId, day, performedOn, sets, best, e1rm, volume }] }]
 * with sessions oldest -> newest, and exercises ordered by most recently trained first.
 */
export function groupByExercise(rows) {
  const byKey = new Map();
  for (const [i, r] of rows.entries()) {
    const key = nameKey(r.exercise_name);
    let ex = byKey.get(key);
    if (!ex) {
      ex = { key, name: r.exercise_name, sessions: [] };
      byKey.set(key, ex);
    }
    ex.name = r.exercise_name; // latest spelling wins
    ex.lastRow = i;
    let s = ex.sessions[ex.sessions.length - 1];
    if (!s || s.sessionId !== r.session_id) {
      s = { sessionId: r.session_id, day: r.day, performedOn: r.performed_on, sets: [] };
      ex.sessions.push(s);
    }
    s.sets.push({ setNumber: r.set_number, weight: r.weight, reps: r.reps });
  }
  const list = [...byKey.values()];
  for (const ex of list) {
    for (const s of ex.sessions) {
      s.best = bestSet(s.sets);
      s.e1rm = Math.max(...s.sets.map((x) => e1rm(x.weight, x.reps)));
      s.volume = volume(s.sets);
    }
    ex.best = bestSet(ex.sessions.map((s) => s.best));
    ex.bestE1rm = Math.max(...ex.sessions.map((s) => s.e1rm));
    ex.lastTrained = ex.sessions[ex.sessions.length - 1].performedOn;
  }
  // Most recently trained first (rows are chronological, so the later last row wins).
  return list.sort((a, b) => b.lastRow - a.lastRow);
}

export function isPR(info) {
  return !!info && (info.weightPR || info.e1rmPR);
}

export function prCount(sessionPRs) {
  if (!sessionPRs) return 0;
  let n = 0;
  for (const info of sessionPRs.values()) if (isPR(info)) n++;
  return n;
}

export { nameKey };
