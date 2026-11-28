import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { localISODate } from "../constants/days";
import {
  clearActiveWorkout,
  getActiveWorkout,
  getDayExercises,
  getLastSetsByName,
  saveActiveWorkout,
  saveSession,
} from "../db/queries";
import { formatWeight, parseRepsInput, parseWeightInput } from "../lib/stats";

const MAX_TRACKED_DURATION_SEC = 5 * 60 * 60; // longer than this = left open, duration unknown

let counter = 0;
const uid = () => `${Date.now().toString(36)}-${(counter++).toString(36)}`;

// Builds one exercise of a new workout, prefilled from the last time it was done.
function makeEntry(exercise, previous) {
  const count = Math.max(1, exercise.target_sets);
  const sets = Array.from({ length: count }, (_, i) => {
    const prev = previous[i] ?? previous[previous.length - 1];
    return {
      id: uid(),
      weight: prev ? formatWeight(prev.weight) : "",
      reps: prev ? String(prev.reps) : String(exercise.target_reps),
      done: false,
    };
  });
  return {
    id: uid(),
    name: exercise.name,
    targetSets: exercise.target_sets,
    targetReps: exercise.target_reps,
    previous: previous.map((p) => ({ weight: p.weight, reps: p.reps })),
    sets,
  };
}

export function countSets(workout) {
  let done = 0;
  let total = 0;
  for (const e of workout?.entries ?? []) {
    for (const s of e.sets) {
      total++;
      if (s.done) done++;
    }
  }
  return { done, total, pending: total - done };
}

/**
 * State for the in-progress workout of `day`: restores the saved draft or starts a new one,
 * and persists every change (debounced, flushed when leaving or backgrounding the app).
 */
export function useActiveWorkout(db, day) {
  const [workout, setWorkout] = useState(null);
  const [error, setError] = useState(null);
  const saveTimer = useRef(null);
  const pendingSave = useRef(Promise.resolve());
  const latest = useRef(null);
  const closed = useRef(false); // finished or discarded: stop persisting

  // Load existing draft or create a new one.
  useEffect(() => {
    if (day === null) return;
    let isActive = true;
    (async () => {
      try {
        const existing = await getActiveWorkout(db);
        let next;
        if (existing && existing.day === day && Array.isArray(existing.entries)) {
          next = {
            startedAt: existing.startedAt ?? Date.now(),
            performedOn: existing.performedOn ?? localISODate(),
            entries: existing.entries,
          };
        } else {
          const exercises = await getDayExercises(db, day);
          const entries = await Promise.all(
            exercises.map(async (ex) => makeEntry(ex, await getLastSetsByName(db, ex.name)))
          );
          next = { startedAt: Date.now(), performedOn: localISODate(), entries };
          if (entries.length > 0) await saveActiveWorkout(db, day, next);
        }
        if (isActive) {
          latest.current = next;
          setWorkout(next);
        }
      } catch (e) {
        console.error("Failed to start workout", e);
        if (isActive) setError("Couldn't load this workout.");
      }
    })();
    return () => {
      isActive = false;
    };
  }, [db, day]);

  const writeNow = useCallback(() => {
    if (closed.current || !latest.current || latest.current.entries.length === 0) return pendingSave.current;
    const snapshot = latest.current;
    pendingSave.current = pendingSave.current
      .then(() => (closed.current ? undefined : saveActiveWorkout(db, day, snapshot)))
      .catch((e) => console.error("Failed to save workout draft", e));
    return pendingSave.current;
  }, [db, day]);

  const flush = useCallback(() => {
    if (saveTimer.current) {
      clearTimeout(saveTimer.current);
      saveTimer.current = null;
      return writeNow();
    }
    return pendingSave.current;
  }, [writeNow]);

  // Debounced persistence on every change.
  useEffect(() => {
    if (!workout || closed.current) return;
    latest.current = workout;
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      saveTimer.current = null;
      writeNow();
    }, 400);
  }, [workout, writeNow]);

  // Save immediately when the app goes to the background, and when leaving the screen.
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state !== "active") flush();
    });
    return () => {
      sub.remove();
      flush();
    };
  }, [flush]);

  const update = useCallback((fn) => setWorkout((prev) => (prev ? fn(prev) : prev)), []);

  const mapEntry = (entryId, fn) =>
    update((w) => ({ ...w, entries: w.entries.map((e) => (e.id === entryId ? fn(e) : e)) }));

  const updateSet = (entryId, setId, patch) =>
    mapEntry(entryId, (e) => ({ ...e, sets: e.sets.map((s) => (s.id === setId ? { ...s, ...patch } : s)) }));

  const addSet = (entryId) =>
    mapEntry(entryId, (e) => {
      const last = e.sets[e.sets.length - 1];
      return {
        ...e,
        sets: [...e.sets, { id: uid(), weight: last?.weight ?? "", reps: last?.reps ?? String(e.targetReps), done: false }],
      };
    });

  const removeSet = (entryId, setId) =>
    mapEntry(entryId, (e) => ({ ...e, sets: e.sets.filter((s) => s.id !== setId) }));

  const setPerformedOn = (iso) => update((w) => ({ ...w, performedOn: iso }));

  const stopPersisting = async () => {
    closed.current = true;
    clearTimeout(saveTimer.current);
    saveTimer.current = null;
    await pendingSave.current; // let an in-flight draft write land before we delete it
  };

  // Saves completed sets as a session. Returns the new session id. Throws on invalid data.
  const finish = async () => {
    const w = latest.current ?? workout;
    const entries = [];
    for (const e of w.entries) {
      const sets = [];
      for (const [i, s] of e.sets.entries()) {
        if (!s.done) continue;
        const weight = parseWeightInput(s.weight);
        const reps = parseRepsInput(s.reps);
        if (weight === null || reps === null) {
          throw new Error(`${e.name}, set ${i + 1} has an invalid weight or reps.`);
        }
        sets.push({ weight, reps });
      }
      if (sets.length > 0) entries.push({ name: e.name, sets });
    }
    if (entries.length === 0) throw new Error("Complete at least one set first.");

    const elapsed = Math.round((Date.now() - w.startedAt) / 1000);
    await stopPersisting();
    try {
      return await saveSession(db, {
        day,
        performedOn: w.performedOn,
        durationSec: elapsed > 0 && elapsed <= MAX_TRACKED_DURATION_SEC ? elapsed : null,
        entries,
      });
    } catch (e) {
      closed.current = false; // keep the draft alive so nothing is lost
      writeNow();
      throw e;
    }
  };

  const discard = async () => {
    await stopPersisting();
    await clearActiveWorkout(db);
  };

  return { workout, error, updateSet, addSet, removeSet, setPerformedOn, finish, discard, flush };
}
