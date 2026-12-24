"use client";

import { useRef } from "react";

/** A second Enter while the first is still being sent does nothing. */
export function useSubmitOnce<TValues>(
  submit: (values: TValues) => unknown,
) {
  const isBusyRef = useRef(false);

  return async (values: TValues) => {
    if (isBusyRef.current) return;

    isBusyRef.current = true;
    try {
      await submit(values);
    } finally {
      isBusyRef.current = false;
    }
  };
}
