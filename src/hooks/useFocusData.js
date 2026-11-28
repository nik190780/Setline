import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

/**
 * Runs `load()` every time the screen gains focus and keeps the latest result.
 * Returns { data, error, reload }. `load` should be wrapped in useCallback by the caller.
 */
export function useFocusData(load) {
  const [state, setState] = useState({ data: null, error: null });

  const run = useCallback(
    (isActive = () => true) =>
      load()
        .then((data) => {
          if (isActive()) setState({ data, error: null });
        })
        .catch((e) => {
          console.error("Failed to load screen data", e);
          if (isActive()) setState((s) => ({ ...s, error: e }));
        }),
    [load]
  );

  useFocusEffect(
    useCallback(() => {
      let active = true;
      run(() => active);
      return () => {
        active = false;
      };
    }, [run])
  );

  return { ...state, reload: run };
}
