"use client";

import { useCallback, useState } from "react";

/** Collects which parts of a form are uploading; saving waits for all of them. */
export function useBusyUploads() {
  const [busy, setBusy] = useState<string[]>([]);

  const set = useCallback((key: string, isBusy: boolean) => {
    setBusy((current) => {
      if (current.includes(key) === isBusy) return current;
      return isBusy
        ? [...current, key]
        : current.filter((other) => other !== key);
    });
  }, []);
  const setThumbnail = useCallback(
    (is: boolean) => set("thumbnail", is),
    [set],
  );
  const setText = useCallback((is: boolean) => set("text", is), [set]);
  const setVideo = useCallback((is: boolean) => set("video", is), [set]);

  return { isUploading: busy.length > 0, setThumbnail, setText, setVideo };
}
