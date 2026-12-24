"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** `false` on the server and in the hydration render, then `true`. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
