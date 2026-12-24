import { useEffect, useRef, useState } from "react";

export type GetVideoSource = () => Promise<{ url: string }>;

export type VideoSourceState = {
  status: "idle" | "loading" | "ready" | "failed";
  url?: string;
  /** Grows with every request, because a new request can give the same URL. */
  revision: number;
};

/** Asks for the video's URL, again and again when needed. `prepare` runs next to it, and both must succeed. */
export function useVideoSource(
  getSource: GetVideoSource,
  prepare: () => Promise<unknown>,
) {
  const [state, setState] = useState<VideoSourceState>({
    status: "idle",
    revision: 0,
  });
  const lastRequestRef = useRef(0);

  useEffect(
    () => () => {
      lastRequestRef.current += 1;
    },
    [],
  );

  async function request() {
    lastRequestRef.current += 1;
    const id = lastRequestRef.current;
    setState((current) => ({ ...current, status: "loading" }));

    try {
      const [{ url }] = await Promise.all([getSource(), prepare()]);
      if (id !== lastRequestRef.current) return;
      setState({ status: "ready", url, revision: id });
    } catch {
      if (id !== lastRequestRef.current) return;
      setState((current) => ({ ...current, status: "failed" }));
    }
  }

  function fail() {
    setState((current) => ({ ...current, status: "failed" }));
  }

  return { source: state, request, fail };
}
