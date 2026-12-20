"use client";
import { useEffect, useState } from "react";
import { useActive, useDerived, useStore } from "./store";

export function useHydrated() {
  const [h, setH] = useState(false);
  useEffect(() => {
    const done = () => setH(true);
    if (useStore.persist.hasHydrated()) done();
    const unsub = useStore.persist.onFinishHydration(done);
    return unsub;
  }, []);
  return h;
}

/** Loading → empty (no analysed workspace yet) → ready. */
export function useWorkspace() {
  const hydrated = useHydrated();
  const w = useActive();
  const d = useDerived(w);
  if (!hydrated) return { state: "loading" as const, w: null, d: null };
  if (!w || !w.run || !d) return { state: "empty" as const, w, d: null };
  return { state: "ready" as const, w, d };
}
