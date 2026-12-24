"use client";

import { useEffect, useRef } from "react";
import { VideoPlayer } from "@repo/frontend/components/video-player";
import type { VideoValue } from "./types";

/** Plays a video picked on this page from the file itself, and a saved one from its link. */
export function VideoPreview({
  video,
  title,
  poster,
  getSavedSource,
}: {
  video: VideoValue;
  title: string;
  poster?: string;
  getSavedSource?: () => Promise<{ url: string }>;
}) {
  const objectUrlRef = useRef<string>(undefined);

  useEffect(
    () => () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    },
    [],
  );

  async function getSource() {
    if (!video.file) {
      if (!getSavedSource) throw new Error("NO_VIDEO_SOURCE");
      return getSavedSource();
    }

    objectUrlRef.current ??= URL.createObjectURL(video.file);
    return { url: objectUrlRef.current };
  }

  return (
    <VideoPlayer
      key={video.id}
      getSource={getSource}
      title={title}
      poster={poster}
      className="rounded-xl"
    />
  );
}
