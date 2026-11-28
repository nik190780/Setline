import { useCallback, useEffect, useState } from "react";
import { getSetting, setSetting } from "../db/queries";
import { haptics } from "../lib/haptics";

const MIN = 15;
const MAX = 600;
const clamp = (n) => Math.min(MAX, Math.max(MIN, n));

/**
 * Rest countdown between sets. Based on an end timestamp, so it stays correct after the
 * app has been in the background. The last adjusted length becomes the default.
 */
export function useRestTimer(db) {
  const [duration, setDuration] = useState(90);
  const [endsAt, setEndsAt] = useState(null);
  const [total, setTotal] = useState(90);
  const [now, setNow] = useState(() => Date.now());
  const [justFinished, setJustFinished] = useState(false);

  useEffect(() => {
    getSetting(db, "rest_seconds", "90")
      .then((v) => {
        const n = Number(v);
        if (Number.isFinite(n) && n > 0) setDuration(clamp(n));
      })
      .catch(() => {});
  }, [db]);

  useEffect(() => {
    if (endsAt === null) return;
    const tick = () => {
      const t = Date.now();
      setNow(t);
      if (t >= endsAt) {
        setEndsAt(null);
        setJustFinished(true);
        haptics.success();
      }
    };
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [endsAt]);

  useEffect(() => {
    if (!justFinished) return;
    const id = setTimeout(() => setJustFinished(false), 3000);
    return () => clearTimeout(id);
  }, [justFinished]);

  const start = useCallback(() => {
    setJustFinished(false);
    setTotal(duration);
    setNow(Date.now());
    setEndsAt(Date.now() + duration * 1000);
  }, [duration]);

  const adjust = useCallback(
    (deltaSec) => {
      const next = clamp(duration + deltaSec);
      setDuration(next);
      setSetting(db, "rest_seconds", next).catch(() => {});
      setTotal((t) => Math.max(MIN, t + deltaSec));
      setEndsAt((e) => (e === null ? e : Math.max(Date.now() + 1000, e + deltaSec * 1000)));
    },
    [db, duration]
  );

  const skip = useCallback(() => {
    setEndsAt(null);
    setJustFinished(false);
  }, []);

  const active = endsAt !== null;
  const remaining = active ? Math.max(0, Math.ceil((endsAt - now) / 1000)) : 0;
  return {
    active,
    remaining,
    progress: active ? Math.min(1, remaining / total) : 0,
    duration,
    justFinished,
    start,
    adjust,
    skip,
  };
}
