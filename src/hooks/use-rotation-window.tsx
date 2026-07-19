import { useEffect, useState } from "react";
import { getWindowKey, msUntilNextWindow } from "@/lib/rotation";

/** Returns the current 30-minute window key. Updates automatically at the boundary. */
export function useRotationWindow(): number {
  const [key, setKey] = useState(() => getWindowKey());
  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      timer = setTimeout(() => {
        if (cancelled) return;
        setKey(getWindowKey());
        schedule();
      }, msUntilNextWindow() + 250);
    };
    schedule();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, []);
  return key;
}