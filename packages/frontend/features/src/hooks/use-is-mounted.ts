"use client";

import { useCallback, useEffect, useRef } from "react";

/** Tells, after a request, whether the person is still on the form that sent it. */
export function useIsMounted() {
  const isMountedRef = useRef(false);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  return useCallback(() => isMountedRef.current, []);
}
