"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { Play } from "lucide-react";
import { cn } from "../../utils";
import { useVideoSource, type GetVideoSource } from "./use-video-source";
import { VideoStatus } from "./video-status";

const loadPlayer = () => import("./player");
const Player = dynamic(() => import("./player"), { ssr: false });

/**
 * A poster until the person presses play. Only then the player's code and the video's URL are requested.
 * To show another video, mount the component again with a new `key`.
 */
export function VideoPlayer({
  getSource,
  title,
  poster,
  onEnded,
  className,
}: {
  /** Called on play, and again when the URL has expired. A rejection shows "Try again". */
  getSource: GetVideoSource;
  /** Names the play button for screen readers. */
  title?: string;
  /** Image URL. Without it the poster is a plain background. */
  poster?: string;
  onEnded?: () => void;
  className?: string;
}) {
  const t = useTranslations("videoPlayer");
  const { source, request, fail } = useVideoSource(getSource, loadPlayer);
  const [hasStarted, setHasStarted] = useState(false);

  return (
    <div
      className={cn(
        "text-accent-foreground relative isolate aspect-video w-full overflow-hidden rounded-3xl",
        className,
      )}
    >
      {source.url && (
        <Player
          source={source}
          onRequestSource={request}
          onFail={fail}
          onStart={() => setHasStarted(true)}
          onEnded={onEnded}
        />
      )}
      {!hasStarted && (
        <div className={cn("absolute inset-0 z-10", !poster && "bg-accent")}>
          {poster ? (
            <img src={poster} alt="" className="size-full object-cover" />
          ) : (
            <div className="size-full bg-[radial-gradient(circle_at_50%_40%,color-mix(in_oklab,currentColor_16%,transparent),transparent_65%)]" />
          )}
          {source.status === "idle" ? (
            <button
              type="button"
              onClick={request}
              aria-label={title ? t("playNamed", { title }) : t("play")}
              className="group absolute inset-0 flex cursor-pointer items-center justify-center outline-none"
            >
              <span className="bg-accent-foreground text-accent group-focus-visible:ring-accent-foreground/50 flex size-16 items-center justify-center rounded-full shadow-lg transition-transform group-hover:scale-105 group-focus-visible:ring-4 motion-reduce:transition-none">
                {/* The triangle looks centred only when it sits a little to the right. */}
                <Play aria-hidden className="size-6 translate-x-0.5" />
              </span>
            </button>
          ) : (
            <VideoStatus
              isFailed={source.status === "failed"}
              onRetry={request}
              className={poster && "bg-black/50 text-white"}
            />
          )}
        </div>
      )}
    </div>
  );
}
