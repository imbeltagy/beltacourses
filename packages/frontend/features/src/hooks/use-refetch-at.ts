"use client";

import { useEffect, useRef } from "react";

const LONGEST_WAIT_MS = 5 * 60_000;
const OVERDUE_WAIT_MS = 30_000;

/**
 * Asks again once `time` has passed, such as when a reservation runs out. The clock of this device can be
 * wrong, so it also asks now and then before `time`, and after it until the answer changes.
 */
export function useRefetchAt(time: string | undefined, refetch: () => unknown) {
  const refetchRef = useRef(refetch);
  useEffect(() => {
    refetchRef.current = refetch;
  });

  useEffect(() => {
    if (!time) return;
    let timer: ReturnType<typeof setTimeout>;
    const wait = () => {
      const left = Date.parse(time) - Date.now();
      // A second late, so that the server's clock has passed it too.
      const delay =
        left > 0 ? Math.min(left + 1000, LONGEST_WAIT_MS) : OVERDUE_WAIT_MS;
      timer = setTimeout(() => {
        void refetchRef.current();
        wait();
      }, delay);
    };
    wait();

    return () => clearTimeout(timer);
  }, [time]);
}
