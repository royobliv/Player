import { useEffect, useRef, type RefObject } from "react";
import type HlsType from "hls.js";
import { isHls } from "@/lib/sources";

export interface HlsLevel {
  index: number;
  height: number;
  bitrate: number;
}

interface Options {
  onLevels?: (levels: HlsLevel[]) => void;
  onLevelSwitched?: (index: number, height: number) => void;
  onFatal?: (msg: string) => void;
}

/** Attaches a source to the video: hls.js for .m3u8 (native HLS where MSE is unavailable), plain src otherwise. */
export function useHls(videoRef: RefObject<HTMLVideoElement | null>, src: string, opts: Options) {
  const hlsRef = useRef<HlsType | null>(null);
  const cb = useRef(opts);
  cb.current = opts;

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !src) return;
    let cancelled = false;
    cb.current.onLevels?.([]);

    if (!isHls(src)) {
      video.src = src;
      video.load();
      return () => {
        cancelled = true;
      };
    }

    (async () => {
      if (video.canPlayType("application/vnd.apple.mpegurl")) {
        video.src = src;
        video.load();
        return;
      }
      const { default: Hls } = await import("hls.js");
      if (cancelled) return;
      if (!Hls.isSupported()) {
        if (video.canPlayType("application/vnd.apple.mpegurl")) {
          video.src = src;
          video.load();
        } else cb.current.onFatal?.("HLS not supported");
        return;
      }
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: false,
        capLevelToPlayerSize: true,
        startLevel: -1,
        maxBufferLength: 30,
        backBufferLength: 30,
      });
      hlsRef.current = hls;
      hls.on(Hls.Events.MANIFEST_PARSED, (_e, data) => {
        cb.current.onLevels?.(
          data.levels.map((l, index) => ({ index, height: l.height, bitrate: l.bitrate })),
        );
      });
      hls.on(Hls.Events.LEVEL_SWITCHED, (_e, data) => {
        cb.current.onLevelSwitched?.(data.level, hls.levels[data.level]?.height ?? 0);
      });
      let mediaRetried = false;
      hls.on(Hls.Events.ERROR, (_e, data) => {
        if (!data.fatal) return;
        if (
          data.type === Hls.ErrorTypes.MEDIA_ERROR &&
          data.details !== Hls.ErrorDetails.MANIFEST_INCOMPATIBLE_CODECS_ERROR &&
          !mediaRetried
        ) {
          mediaRetried = true;
          hls.recoverMediaError();
          return;
        }
        cb.current.onFatal?.(data.details);
      });
      hls.loadSource(src);
      hls.attachMedia(video);
    })().catch((error) => {
      if (!cancelled)
        cb.current.onFatal?.(error instanceof Error ? error.message : "HLS failed to load");
    });

    return () => {
      cancelled = true;
      hlsRef.current?.destroy();
      hlsRef.current = null;
    };
  }, [src, videoRef]);

  return hlsRef;
}
