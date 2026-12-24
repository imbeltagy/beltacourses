"use client";

import { useEffect, useRef } from "react";

/** Asks again once `time` has passed, such as when a reservation runs out. */
export function useRefetchAt(time: string | undefined, refetch: () => unknown) {
  const refetchRef = useRef(refetch);
  useEffect(() => {
    refetchRef.current = refetch;
  });

  useEffect(() => {
    if (!time) return;
    // A second late, so that the server's clock has passed it too.
    const delay = Math.max(Date.parse(time) - Date.now(), 0) + 1000;
    const timer = setTimeout(() => void refetchRef.current(), delay);

    return () => clearTimeout(timer);
  }, [time]);
}
