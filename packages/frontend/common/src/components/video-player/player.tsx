import { useEffect, useRef } from "react";
import { useLocale } from "next-intl";
import {
  createPlayer,
  errorFeature,
  remotePlaybackFeature,
} from "@videojs/react";
import { createI18n } from "@videojs/react/i18n";
import { Video, videoFeatures, VideoSkin } from "@videojs/react/video";
import "@videojs/react/i18n/locales/ar/register";
import "@videojs/react/video/skin.css";
import type { VideoSourceState } from "./use-video-source";
import { VideoStatus } from "./video-status";

/*
 * Without the library's error dialog, because an expired URL is not an error for the viewer, and without casting,
 * because another device cannot ask for a new URL.
 */
const { Player: VideoJsPlayer } = createPlayer({
  features: videoFeatures.filter(
    (feature) => feature !== errorFeature && feature !== remotePlaybackFeature,
  ),
});

/** Knows only the languages registered above; the library's default provider adds a file per language to the build. */
const { I18nProvider } = createI18n();

export default function Player({
  source,
  onRequestSource,
  onFail,
  onStart,
  onEnded,
}: {
  source: VideoSourceState;
  onRequestSource: () => void;
  onFail: () => void;
  /** The first picture is ready. */
  onStart: () => void;
  onEnded?: () => void;
}) {
  const locale = useLocale();
  const videoRef = useRef<HTMLVideoElement>(null);
  /** What a new source must continue from. */
  const playbackRef = useRef({ time: 0, rate: 1, isPlaying: true });
  /** `false` from the failure of a source until the next one took its place: those events are not the viewer's. */
  const isSettledRef = useRef(false);
  const canPlayRef = useRef(false);

  useEffect(() => {
    isSettledRef.current = false;
    canPlayRef.current = false;
    // The same URL twice in a row changes no attribute, so the browser would keep the failed one.
    videoRef.current?.load();
  }, [source.revision]);

  function remember(change: Partial<typeof playbackRef.current>) {
    if (isSettledRef.current) Object.assign(playbackRef.current, change);
  }

  function resume(video: HTMLVideoElement) {
    const { time, rate, isPlaying } = playbackRef.current;
    if (time > 0) video.currentTime = time;
    video.playbackRate = rate;
    isSettledRef.current = true;
    // A browser may refuse to start with sound; the skin then shows its own play button.
    if (isPlaying) video.play().catch(() => remember({ isPlaying: false }));
  }

  function handleCanPlay() {
    if (canPlayRef.current) return;
    canPlayRef.current = true;
    onStart();
    // The play button of the poster is gone, and the keyboard shortcuts work inside the player.
    if (document.activeElement === document.body) {
      videoRef.current
        ?.closest<HTMLElement>("[tabindex]")
        ?.focus({ preventScroll: true });
    }
  }

  function handleError(video: HTMLVideoElement) {
    const isBroken = video.error?.code === MediaError.MEDIA_ERR_DECODE;
    isSettledRef.current = false;

    // A source that has played and then fails has most likely expired.
    if (canPlayRef.current && !isBroken) onRequestSource();
    else onFail();
  }

  return (
    <VideoJsPlayer>
      <I18nProvider locale={locale}>
        <VideoSkin className="video-player__skin">
          <Video
            ref={videoRef}
            src={source.url}
            playsInline
            preload="auto"
            fallback={null}
            onLoadedMetadata={(event) => resume(event.currentTarget)}
            onCanPlay={handleCanPlay}
            onTimeUpdate={(event) =>
              remember({ time: event.currentTarget.currentTime })
            }
            onSeeking={(event) =>
              remember({ time: event.currentTarget.currentTime })
            }
            onRateChange={(event) =>
              remember({ rate: event.currentTarget.playbackRate })
            }
            onPlay={() => remember({ isPlaying: true })}
            onPause={() => remember({ isPlaying: false })}
            onError={(event) => handleError(event.currentTarget)}
            onEnded={onEnded}
          />
          {source.status !== "ready" && (
            <VideoStatus
              isFailed={source.status === "failed"}
              onRetry={onRequestSource}
              className="bg-black/70 text-white"
            />
          )}
        </VideoSkin>
      </I18nProvider>
    </VideoJsPlayer>
  );
}
