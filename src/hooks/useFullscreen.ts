import { useCallback, useEffect, useState, type RefObject } from "react";

type AnyDoc = Document & { webkitFullscreenElement?: Element; webkitExitFullscreen?: () => void };
type AnyEl = HTMLElement & { webkitRequestFullscreen?: () => void };
type AnyVideo = HTMLVideoElement & {
  webkitEnterFullscreen?: () => void;
  webkitExitFullscreen?: () => void;
  webkitDisplayingFullscreen?: boolean;
};

export function useFullscreen(
  containerRef: RefObject<HTMLElement | null>,
  videoRef: RefObject<HTMLVideoElement | null>,
) {
  const [isFullscreen, setFs] = useState(false);

  useEffect(() => {
    const d = document as AnyDoc;
    const video = videoRef.current as AnyVideo | null;
    const onChange = () => setFs(!!(d.fullscreenElement || d.webkitFullscreenElement));
    const begin = () => setFs(true);
    const end = () => {
      setFs(false);
      try {
        screen.orientation?.unlock?.();
      } catch {
        /* unsupported */
      }
    };
    video?.addEventListener("webkitbeginfullscreen", begin);
    video?.addEventListener("webkitendfullscreen", end);
    document.addEventListener("fullscreenchange", onChange);
    document.addEventListener("webkitfullscreenchange", onChange);
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      document.removeEventListener("webkitfullscreenchange", onChange);
      video?.removeEventListener("webkitbeginfullscreen", begin);
      video?.removeEventListener("webkitendfullscreen", end);
    };
  }, [videoRef]);

  const enter = useCallback(async () => {
    const el = containerRef.current as AnyEl | null;
    const v = videoRef.current as AnyVideo | null;
    if (!el) return;
    try {
      if (el.requestFullscreen) await el.requestFullscreen({ navigationUI: "hide" });
      else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
      else v?.webkitEnterFullscreen?.();
    } catch {
      try {
        v?.webkitEnterFullscreen?.();
      } catch {
        /* unsupported */
      }
    }
    try {
      const o = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
      await o.lock?.("landscape");
    } catch {
      /* orientation lock unsupported */
    }
  }, [containerRef, videoRef]);

  const exit = useCallback(async () => {
    const d = document as AnyDoc;
    try {
      if (d.fullscreenElement) await d.exitFullscreen();
      else if (d.webkitFullscreenElement) d.webkitExitFullscreen?.();
      else (videoRef.current as AnyVideo | null)?.webkitExitFullscreen?.();
    } catch {
      /* ignore */
    }
    try {
      screen.orientation?.unlock?.();
    } catch {
      /* ignore */
    }
  }, [videoRef]);

  const toggle = useCallback(() => (isFullscreen ? exit() : enter()), [isFullscreen, enter, exit]);

  return { isFullscreen, enter, exit, toggle };
}
