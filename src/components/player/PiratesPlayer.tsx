import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ArrowClockwise,
  ArrowCounterClockwise,
  ArrowsIn,
  ArrowsOut,
  CaretDown,
  FastForward,
  Gauge,
  Keyboard,
  LockSimple,
  LockSimpleOpen,
  Pause,
  PictureInPicture,
  Play,
  Rectangle,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  SpeakerHigh,
  SpeakerLow,
  SpeakerSimpleSlash,
  Sun,
  WarningCircle,
  X,
} from "@phosphor-icons/react";
import { useHls, type HlsLevel } from "@/hooks/useHls";
import { useFullscreen } from "@/hooks/useFullscreen";
import { SEEK_STEP, clamp, formatSigned, formatTime } from "@/lib/format";
import { DEFAULT_MP4_FALLBACK, isHls, type SourceOption, type VideoItem } from "@/lib/sources";
import { SeekBar, TimeDisplay } from "./SeekBar";
import { SettingsMenu, SPEEDS, type QualityOption } from "./SettingsMenu";
import { BufferSpinner, Seek20Icon } from "./icons";
import { Button } from "@/components/ui/button";

export interface PiratesPlayerProps {
  src: string;
  sources?: SourceOption[] | undefined;
  title: string;
  poster?: string | undefined;
  channel?: string | undefined;
  autoplay?: boolean | undefined;
  startAt?: number | undefined;
  loop?: boolean | undefined;
  playlist?: VideoItem[] | undefined;
  fallbackSrc?: string | undefined;
  backupSrc?: string | undefined;
  backupLabel?: string | undefined;
  onNext?: () => void | undefined;
  onPrev?: () => void | undefined;
  onSelect?: (item: VideoItem) => void | undefined;
  onEnded?: () => void | undefined;
  onTimeUpdate?: (t: number, d: number) => void | undefined;
  onReady?: () => void | undefined;
  onPlay?: () => void | undefined;
  onPause?: () => void | undefined;
  onError?: (msg: string) => void | undefined;
  onSpeedChange?: (speed: number) => void | undefined;
  onLoopChange?: (loop: boolean) => void | undefined;
  theater?: boolean | undefined;
  onTheaterToggle?: () => void | undefined;
  keyboard?: boolean | undefined;
  theme?: "dark" | "light" | "system" | undefined;
  className?: string | undefined;
}

export interface PiratesPlayerHandle {
  play: () => void;
  pause: () => void;
  seek: (t: number) => void;
  setSpeed: (s: number) => void;
  setQuality: (q: number) => void;
  video: HTMLVideoElement | null;
}

type Zone = "left" | "center" | "right";
const LS = {
  vol: "pots_volume",
  muted: "pots_muted",
  rate: "pots_rate",
  resume: (s: string) => `pots_resume_${s}`,
};

export const PiratesPlayer = forwardRef<PiratesPlayerHandle, PiratesPlayerProps>(
  function PiratesPlayer(props, ref) {
    const {
      src,
      sources,
      title,
      poster,
      channel,
      autoplay = false,
      startAt,
      playlist,
      onNext,
      onPrev,
      onSelect,
      theater,
      onTheaterToggle,
      keyboard = true,
      className = "",
    } = props;
    const cbs = useRef(props);
    cbs.current = props;

    const idx = playlist?.findIndex((p) => p.src === src) ?? -1;
    const nextItem = playlist && idx >= 0 ? playlist[(idx + 1) % playlist.length] : undefined;
    const recs = playlist?.filter((p) => p.src !== src).slice(0, 3) ?? [];

    const containerRef = useRef<HTMLDivElement>(null);
    const videoRef = useRef<HTMLVideoElement>(null);
    const { isFullscreen, enter, exit, toggle: toggleFs } = useFullscreen(containerRef, videoRef);

    // ---------- source ----------
    const [mp4Index, setMp4Index] = useState(0);
    const [usingFallback, setUsingFallback] = useState(false);
    const [usingBackup, setUsingBackup] = useState(false);
    const fallback = props.fallbackSrc ?? (isHls(src) ? DEFAULT_MP4_FALLBACK : undefined);
    const activeSrc =
      usingBackup && props.backupSrc
        ? props.backupSrc
        : usingFallback && fallback
          ? fallback
          : sources?.length
            ? (sources[mp4Index]?.src ?? src)
            : src;
    const pendingRestore = useRef<{ t: number; play: boolean } | null>(null);

    useEffect(() => {
      setMp4Index(0);
      setUsingFallback(false);
      setUsingBackup(false);
      setError(null);
      setEnded(null);
      setStarted(autoplay);
      setLevels([]);
      setLevel(-1);
    }, [src]); // eslint-disable-line react-hooks/exhaustive-deps

    // ---------- state ----------
    const [playing, setPlaying] = useState(false);
    const [started, setStarted] = useState(autoplay);
    const [buffering, setBuffering] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [controls, setControls] = useState(true);
    const [settingsOpen, setSettingsOpen] = useState(false);
    const [speed, setSpeedState] = useState(1);
    const [volume, setVolume] = useState(1);
    const [muted, setMuted] = useState(false);
    const [loop, setLoop] = useState(!!props.loop);
    const [autoplayNext, setAutoplayNext] = useState(true);
    const [stableControls, setStableControls] = useState(false);
    const [gestures, setGestures] = useState(true);
    const [pauseHidden, setPauseHidden] = useState(false);
    const [locked, setLocked] = useState(false);
    const [unlockFlash, setUnlockFlash] = useState(false);
    const [levels, setLevels] = useState<HlsLevel[]>([]);
    const [level, setLevel] = useState(-1);
    const [autoHeight, setAutoHeight] = useState(0);
    const [toast, setToast] = useState<{ msg: string; k: number } | null>(null);
    const [ripple, setRipple] = useState<{
      side: "left" | "right";
      amount: number;
      k: number;
    } | null>(null);
    const [boost, setBoost] = useState(false);
    const [swipeSeek, setSwipeSeek] = useState<number | null>(null);
    const [indicator, setIndicator] = useState<{
      type: "volume" | "brightness";
      value: number;
    } | null>(null);
    const [brightness, setBrightness] = useState(1);
    const [ended, setEnded] = useState<null | "countdown" | "screen">(null);
    const [countdown, setCountdown] = useState(5);
    const [sheet, setSheet] = useState(false);
    const [shortcuts, setShortcuts] = useState(false);
    const [pipOk, setPipOk] = useState(false);
    const [glassBlur, setGlassBlur] = useState<boolean>(() => {
      if (typeof window === "undefined") return true;
      const stored = localStorage.getItem("pots_glass");
      if (stored === "on") return true;
      if (stored === "off") return false;
      const nav = navigator as Navigator & { deviceMemory?: number };
      if (
        (nav.hardwareConcurrency && nav.hardwareConcurrency <= 4) ||
        (nav.deviceMemory && nav.deviceMemory <= 2)
      ) {
        return false;
      }
      return true;
    });
    const [bufferVisible, setBufferVisible] = useState(false);
    const [bufferPhase, setBufferPhase] = useState<"none" | "long" | "stalled">("none");

    useEffect(() => {
      if (!buffering) {
        setBufferVisible(false);
        setBufferPhase("none");
        return;
      }
      const t1 = window.setTimeout(() => setBufferVisible(true), 300);
      const t2 = window.setTimeout(() => setBufferPhase("long"), 1500);
      const t3 = window.setTimeout(() => setBufferPhase("stalled"), 6000);
      return () => {
        window.clearTimeout(t1);
        window.clearTimeout(t2);
        window.clearTimeout(t3);
      };
    }, [buffering]);

    const onToggleGlass = useCallback((val: boolean) => {
      setGlassBlur(val);
      try {
        localStorage.setItem("pots_glass", val ? "on" : "off");
      } catch {
        /* ignore */
      }
    }, []);

    // ---------- helpers ----------
    const toastTimer = useRef<number>(0);
    const flash = useCallback((msg: string) => {
      window.clearTimeout(toastTimer.current);
      setToast({ msg, k: Date.now() });
      toastTimer.current = window.setTimeout(() => setToast(null), 1000);
    }, []);

    const hideTimer = useRef<number>(0);
    const playingRef = useRef(false);
    const scrubbing = useRef(false);
    const settingsRef = useRef(false);
    settingsRef.current = settingsOpen;
    const stableRef = useRef(stableControls);
    stableRef.current = stableControls;
    const lastTouchTime = useRef(0);

    // Gestures ref initialized early so controls show/hide can inspect boosting safely
    const g = useRef({
      id: -1,
      x: 0,
      y: 0,
      w: 0,
      h: 0,
      rx: 0,
      mode: "none" as "none" | "hseek" | "vadj" | "vswipe",
      adj: "volume" as "volume" | "brightness",
      startVal: 0,
      dx: 0,
      dy: 0,
      delta: 0,
      longTimer: 0,
      singleTimer: 0,
      lastTap: 0,
      streakSide: null as "left" | "right" | null,
      streakAmt: 0,
      streakUntil: 0,
      rippleTimer: 0,
      indTimer: 0,
      boosting: false,
      prevRate: 1,
      ptype: "touch",
    });

    const scheduleHide = useCallback(() => {
      window.clearTimeout(hideTimer.current);
      hideTimer.current = window.setTimeout(() => {
        if (playingRef.current && !scrubbing.current && !settingsRef.current && !stableRef.current)
          setControls(false);
      }, 3500);
    }, []);

    const showControls = useCallback(() => {
      if (g.current.boosting) return;
      setControls(true);
      scheduleHide();
    }, [scheduleHide]);

    const onContainerMouseMove = useCallback(() => {
      // Ignore synthetic mousemove triggered by touch devices
      if (Date.now() - lastTouchTime.current < 650) return;
      showControls();
    }, [showControls]);

    const v = () => videoRef.current;

    const play = useCallback(() => {
      const el = v();
      if (!el) return;
      setStarted(true);
      setEnded(null);
      setPlaying(true);
      playingRef.current = true;
      el.play().catch(() => {
        el.muted = true;
        setMuted(true);
        el.play().catch(() => {
          setStarted(false);
          setPlaying(false);
          playingRef.current = false;
        });
      });
    }, []);

    const pause = useCallback(() => {
      setPlaying(false);
      playingRef.current = false;
      v()?.pause();
    }, []);

    const togglePlay = useCallback(() => {
      const el = v();
      if (!el) return;
      if (el.paused || !playing) {
        play();
      } else {
        pause();
      }
    }, [play, pause, playing]);

    const seek = useCallback((t: number) => {
      const el = v();
      if (!el) return;
      const dur = el.duration;
      const safe = Number.isFinite(dur) ? clamp(t, 0, dur) : Math.max(0, t);
      el.currentTime = safe;
    }, []);

    const seekBy = useCallback(
      (delta: number) => {
        const el = v();
        if (!el) return;
        seek(el.currentTime + delta);
      },
      [seek],
    );

    const setSpeed = useCallback(
      (s: number) => {
        const el = v();
        if (el) el.playbackRate = s;
        setSpeedState(s);
        try {
          localStorage.setItem(LS.rate, String(s));
        } catch {
          /* ignore */
        }
        cbs.current.onSpeedChange?.(s);
        flash(`${s}x speed`);
      },
      [flash],
    );

    const applyVolume = useCallback((val: number, unmuting = true) => {
      const el = v();
      const clamped = clamp(val, 0, 1);
      if (el) {
        el.volume = clamped;
        if (unmuting && el.muted && clamped > 0) el.muted = false;
      }
      setVolume(clamped);
      if (unmuting && clamped > 0) setMuted(false);
      try {
        localStorage.setItem(LS.vol, String(clamped));
        if (unmuting) localStorage.setItem(LS.muted, "false");
      } catch {
        /* ignore */
      }
    }, []);

    const toggleMute = useCallback(() => {
      const el = v();
      if (!el) return;
      const next = !muted;
      el.muted = next;
      setMuted(next);
      try {
        localStorage.setItem(LS.muted, String(next));
      } catch {
        /* ignore */
      }
      flash(next ? "Muted" : "Unmuted");
    }, [muted, flash]);

    const togglePip = useCallback(async () => {
      const el = v();
      if (!el) return;
      try {
        if (document.pictureInPictureElement) await document.exitPictureInPicture();
        else if (document.pictureInPictureEnabled && el.requestPictureInPicture)
          await el.requestPictureInPicture();
      } catch {
        /* ignore */
      }
    }, []);

    // ---------- HLS ----------
    const hlsRef = useHls(videoRef, activeSrc, {
      onLevels: (levs) => setLevels(levs),
      onLevelSwitched: (idx, h) => {
        setLevel(idx);
        setAutoHeight(h);
      },
      onFatal: (msg) => {
        if (fallback && !usingFallback) {
          setUsingFallback(true);
          flash("Reconnecting stream…");
        } else if (props.backupSrc && !usingBackup) {
          setUsingBackup(true);
          flash("Switching to backup…");
        } else {
          setError(msg);
          cbs.current.onError?.(msg);
        }
      },
    });

    const setQuality = useCallback(
      (q: number) => {
        const h = hlsRef.current;
        if (h) {
          h.currentLevel = q;
          setLevel(q);
          flash(
            q === -1
              ? "Quality: Auto"
              : `Quality: ${levels[q]?.height ? `${levels[q]?.height}p` : "level " + q}`,
          );
          return;
        }
        if (sources && sources[q]) {
          const el = v();
          pendingRestore.current = el ? { t: el.currentTime, play: !el.paused } : null;
          setMp4Index(q);
          flash(`Quality: ${sources[q]?.label}`);
        }
      },
      [hlsRef, levels, sources, flash],
    );

    // ---------- imperative handle ----------
    useImperativeHandle(
      ref,
      () => ({
        play,
        pause,
        seek,
        setSpeed,
        setQuality,
        get video() {
          return videoRef.current;
        },
      }),
      [play, pause, seek, setSpeed, setQuality],
    );

    // ---------- initial setup / restore ----------
    useEffect(() => {
      const el = v();
      if (!el) return;
      try {
        const sv = localStorage.getItem(LS.vol);
        const sm = localStorage.getItem(LS.muted);
        const sr = localStorage.getItem(LS.rate);
        if (sv !== null) {
          const n = Number(sv);
          if (Number.isFinite(n)) {
            el.volume = n;
            setVolume(n);
          }
        }
        if (sm === "true") {
          el.muted = true;
          setMuted(true);
        }
        if (sr !== null) {
          const r = Number(sr);
          if (Number.isFinite(r) && r > 0) {
            el.playbackRate = r;
            setSpeedState(r);
          }
        }
      } catch {
        /* ignore */
      }
      setPipOk(document.pictureInPictureEnabled ?? false);
    }, []);

    // Media listeners
    useEffect(() => {
      const el = v();
      if (!el) return;
      let didResume = false;

      const onLoadedMetadata = () => {
        if (!didResume) {
          didResume = true;
          const target =
            startAt !== undefined
              ? startAt
              : (() => {
                  try {
                    const raw = localStorage.getItem(LS.resume(src));
                    const n = raw ? Number(raw) : 0;
                    return Number.isFinite(n) && n > 5 && n < el.duration - 5 ? n : 0;
                  } catch {
                    return 0;
                  }
                })();
          if (target > 0) el.currentTime = target;
        }
        if (pendingRestore.current) {
          el.currentTime = pendingRestore.current.t;
          if (pendingRestore.current.play) el.play().catch(() => {});
          pendingRestore.current = null;
        }
        cbs.current.onReady?.();
      };

      const onPlayEv = () => {
        setPlaying(true);
        playingRef.current = true;
        setBuffering(false);
        scheduleHide();
        cbs.current.onPlay?.();
      };
      const onPauseEv = () => {
        setPlaying(false);
        playingRef.current = false;
        showControls();
        cbs.current.onPause?.();
      };
      const onWaiting = () => setBuffering(true);
      const onPlaying = () => setBuffering(false);
      const onTime = () => {
        cbs.current.onTimeUpdate?.(el.currentTime, el.duration);
        if (
          el.currentTime > 5 &&
          Number.isFinite(el.duration) &&
          el.currentTime < el.duration - 5
        ) {
          try {
            localStorage.setItem(LS.resume(src), String(Math.floor(el.currentTime)));
          } catch {
            /* ignore */
          }
        }
      };
      const onEnd = () => {
        setPlaying(false);
        playingRef.current = false;
        showControls();
        try {
          localStorage.removeItem(LS.resume(src));
        } catch {
          /* ignore */
        }
        cbs.current.onEnded?.();
        if (loop) {
          el.currentTime = 0;
          el.play().catch(() => {});
          return;
        }
        if (autoplayNext && nextItem && onNext) {
          setEnded("countdown");
          setCountdown(5);
        } else {
          setEnded("screen");
        }
      };
      const onErrorEv = () => {
        if (fallback && !usingFallback) {
          setUsingFallback(true);
          flash("Trying MP4 fallback…");
        } else if (props.backupSrc && !usingBackup) {
          setUsingBackup(true);
          flash("Trying backup stream…");
        } else {
          const msg = el.error ? `Error code ${el.error.code}` : "Video error";
          setError(msg);
          cbs.current.onError?.(msg);
        }
      };

      el.addEventListener("loadedmetadata", onLoadedMetadata);
      el.addEventListener("play", onPlayEv);
      el.addEventListener("pause", onPauseEv);
      el.addEventListener("waiting", onWaiting);
      el.addEventListener("playing", onPlaying);
      el.addEventListener("timeupdate", onTime);
      el.addEventListener("ended", onEnd);
      el.addEventListener("error", onErrorEv);

      return () => {
        el.removeEventListener("loadedmetadata", onLoadedMetadata);
        el.removeEventListener("play", onPlayEv);
        el.removeEventListener("pause", onPauseEv);
        el.removeEventListener("waiting", onWaiting);
        el.removeEventListener("playing", onPlaying);
        el.removeEventListener("timeupdate", onTime);
        el.removeEventListener("ended", onEnd);
        el.removeEventListener("error", onErrorEv);
      };
    }, [
      src,
      startAt,
      fallback,
      usingFallback,
      props.backupSrc,
      usingBackup,
      loop,
      autoplayNext,
      nextItem,
      onNext,
      scheduleHide,
      showControls,
      flash,
    ]);

    // Tab visibility pause
    useEffect(() => {
      if (!pauseHidden) return;
      const h = () => {
        const el = v();
        if (!el) return;
        if (document.hidden && !el.paused) el.pause();
      };
      document.addEventListener("visibilitychange", h);
      return () => document.removeEventListener("visibilitychange", h);
    }, [pauseHidden]);

    // Responsive sheet detection
    useEffect(() => {
      if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
      const q = window.matchMedia("(max-width: 640px)");
      const upd = () => setSheet(q.matches);
      upd();
      q.addEventListener?.("change", upd);
      return () => q.removeEventListener?.("change", upd);
    }, []);

    // Countdown timer
    useEffect(() => {
      if (ended !== "countdown") return;
      const t = window.setInterval(() => {
        setCountdown((c) => {
          if (c <= 1) {
            window.clearInterval(t);
            setEnded(null);
            onNext?.();
            return 0;
          }
          return c - 1;
        });
      }, 1000);
      return () => window.clearInterval(t);
    }, [ended, onNext]);

    // Keyboard shortcuts
    useEffect(() => {
      if (!keyboard) return;
      const targetTag = (t: EventTarget | null) =>
        t instanceof HTMLElement && ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName);
      const onKey = (e: KeyboardEvent) => {
        if (targetTag(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
        const el = v();
        if (!el) return;
        const k = e.key;
        if (k === " " || k === "k" || k === "K") {
          e.preventDefault();
          togglePlay();
          showControls();
        } else if (k === "j" || k === "J") {
          e.preventDefault();
          seekBy(-SEEK_STEP);
          showControls();
        } else if (k === "l" || k === "L") {
          e.preventDefault();
          seekBy(SEEK_STEP);
          showControls();
        } else if (k === "ArrowLeft") {
          e.preventDefault();
          seekBy(-5);
          showControls();
        } else if (k === "ArrowRight") {
          e.preventDefault();
          seekBy(5);
          showControls();
        } else if (k === "ArrowUp") {
          e.preventDefault();
          applyVolume(volume + 0.05);
          showControls();
        } else if (k === "ArrowDown") {
          e.preventDefault();
          applyVolume(volume - 0.05);
          showControls();
        } else if (k === "m" || k === "M") {
          e.preventDefault();
          toggleMute();
          showControls();
        } else if (k === "f" || k === "F") {
          e.preventDefault();
          toggleFs();
        } else if (k === "t" || k === "T") {
          e.preventDefault();
          onTheaterToggle?.();
        } else if (k === "i" || k === "I") {
          e.preventDefault();
          togglePip();
        } else if (k === ">") {
          e.preventDefault();
          setSpeed(speedStep(speed, 1));
        } else if (k === "<") {
          e.preventDefault();
          setSpeed(speedStep(speed, -1));
        } else if (k === "Home") {
          e.preventDefault();
          seek(0);
          showControls();
        } else if (k === "End") {
          e.preventDefault();
          if (Number.isFinite(el.duration)) seek(el.duration);
          showControls();
        } else if (k === "n" || k === "N") {
          e.preventDefault();
          onNext?.();
        } else if (k === "p" || k === "P") {
          e.preventDefault();
          onPrev?.();
        } else if (k === "?") {
          e.preventDefault();
          setShortcuts((s) => !s);
        } else if (/^[0-9]$/.test(k)) {
          e.preventDefault();
          const pct = Number(k) / 10;
          if (Number.isFinite(el.duration)) seek(el.duration * pct);
          showControls();
        }
      };
      window.addEventListener("keydown", onKey);
      return () => window.removeEventListener("keydown", onKey);
    }, [
      keyboard,
      togglePlay,
      showControls,
      seekBy,
      seek,
      applyVolume,
      volume,
      toggleMute,
      toggleFs,
      onTheaterToggle,
      togglePip,
      setSpeed,
      speed,
      onNext,
      onPrev,
    ]);

    // ---------- Qualities list ----------
    const qualities: QualityOption[] = useMemo(() => {
      if (levels.length) {
        return [
          { value: -1, label: "Auto" },
          ...levels.map((l, i) => ({ value: i, label: `${l.height}p` })),
        ];
      }
      if (sources?.length) {
        return sources.map((s, i) => ({ value: i, label: s.label }));
      }
      return [];
    }, [levels, sources]);

    const quality = levels.length ? level : mp4Index;
    const qualityLabel = useMemo(() => {
      if (levels.length) {
        if (level === -1) return autoHeight ? `Auto (${autoHeight}p)` : "Auto";
        return `${levels[level]?.height ?? 0}p`;
      }
      if (sources?.length) return sources[mp4Index]?.label ?? "Default";
      return isHls(src) ? "HLS (Auto)" : "Standard";
    }, [levels, level, autoHeight, sources, mp4Index, src]);

    const retry = () => {
      setError(null);
      const el = v();
      if (!el) return;
      el.load();
      play();
    };

    // Gestures state is declared above; brightRef mirrors current brightness for adjustments
    const brightRef = useRef(brightness);
    brightRef.current = brightness;

    useEffect(() => {
      if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
      try {
        navigator.mediaSession.setActionHandler("seekbackward", (details) => {
          seekBy(-(details.seekOffset || SEEK_STEP));
        });
        navigator.mediaSession.setActionHandler("seekforward", (details) => {
          seekBy(details.seekOffset || SEEK_STEP);
        });
      } catch {
        /* ignore */
      }
    }, [seekBy]);

    const doStreak = (side: "left" | "right") => {
      const s = g.current;
      const now = Date.now();
      s.streakAmt =
        s.streakSide === side && now < s.streakUntil ? s.streakAmt + SEEK_STEP : SEEK_STEP;
      s.streakSide = side;
      s.streakUntil = now + 600;
      seekBy(side === "left" ? -SEEK_STEP : SEEK_STEP);
      setRipple({ side, amount: s.streakAmt, k: now });
      window.clearTimeout(s.rippleTimer);
      s.rippleTimer = window.setTimeout(() => {
        setRipple(null);
        s.streakSide = null;
      }, 600);
    };

    const handleTap = (zone: Zone, ptype: string) => {
      const s = g.current;
      const now = Date.now();
      if (locked) {
        setUnlockFlash(true);
        window.setTimeout(() => setUnlockFlash(false), 2000);
        return;
      }
      if (settingsOpen) return setSettingsOpen(false);
      if (zone !== "center" && s.streakSide === zone && now < s.streakUntil && gestures) {
        window.clearTimeout(s.singleTimer);
        return doStreak(zone);
      }
      if (now - s.lastTap < 250) {
        window.clearTimeout(s.singleTimer);
        s.lastTap = 0;
        if (zone === "center" || !gestures) {
          if (ptype === "mouse") toggleFs();
          else togglePlay();
        } else doStreak(zone);
        return;
      }
      s.lastTap = now;
      window.clearTimeout(s.singleTimer);
      s.singleTimer = window.setTimeout(() => {
        setControls((prev) => {
          if (!prev) {
            scheduleHide();
            return true;
          }
          if (ptype === "mouse") {
            togglePlay();
            scheduleHide();
            return true;
          }
          window.clearTimeout(hideTimer.current);
          return false;
        });
      }, 250);
    };

    const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.button > 0) return;
      if (e.pointerType === "touch") lastTouchTime.current = Date.now();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        /* synthetic or released */
      }
      const r = e.currentTarget.getBoundingClientRect();
      const s = g.current;
      Object.assign(s, {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        w: r.width,
        h: r.height,
        rx: e.clientX - r.left,
        ptype: e.pointerType,
        mode: "none",
        dx: 0,
        dy: 0,
        delta: 0,
      });
      window.clearTimeout(s.longTimer);
      if (locked || !gestures) return;
      s.longTimer = window.setTimeout(() => {
        const el = v();
        if (s.mode !== "none" || !el || el.paused) return;
        s.boosting = true;
        s.prevRate = el.playbackRate;
        el.playbackRate = 2;
        setBoost(true);
        setControls(false);
        window.clearTimeout(hideTimer.current);
        window.clearTimeout(s.singleTimer);
        try {
          navigator.vibrate?.(10);
        } catch {
          /* ignore */
        }
      }, 500);
    };

    const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      const s = g.current;
      if (e.pointerType === "mouse" && s.id === -1) {
        if (!controls) showControls();
        else scheduleHide();
        return;
      }
      if (s.id !== e.pointerId || locked) return;
      s.dx = e.clientX - s.x;
      s.dy = e.clientY - s.y;
      if (s.boosting) return;
      const ax = Math.abs(s.dx),
        ay = Math.abs(s.dy);
      if (s.mode === "none" && Math.hypot(ax, ay) > 12) window.clearTimeout(s.longTimer);
      if (s.mode === "none" && gestures && e.pointerType !== "mouse") {
        const el = v();
        if (ax > 24 && ax > ay && el && Number.isFinite(el.duration)) s.mode = "hseek";
        else if (ay > 16 && ay > ax) {
          if (
            isFullscreen &&
            s.rx > s.w * 0.15 &&
            s.rx < s.w * 0.85 &&
            !(s.rx > s.w * 0.4 && s.rx < s.w * 0.6)
          ) {
            s.mode = "vadj";
            s.adj = s.rx < s.w / 2 ? "brightness" : "volume";
            s.startVal =
              s.adj === "volume" ? (el?.muted ? 0 : (el?.volume ?? 1)) : brightRef.current;
          } else s.mode = "vswipe";
        }
      }
      if (s.mode === "hseek") {
        const el = v();
        if (!el) return;
        const span = Math.min(el.duration, 120);
        s.delta = clamp((s.dx / s.w) * span, -el.currentTime, el.duration - el.currentTime);
        setSwipeSeek(s.delta);
      } else if (s.mode === "vadj") {
        const val = clamp(s.startVal - s.dy / (s.h * 0.7));
        if (s.adj === "volume") applyVolume(val, false);
        else setBrightness(Math.max(0.2, val));
        setIndicator({ type: s.adj, value: s.adj === "brightness" ? Math.max(0.2, val) : val });
      }
    };

    const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
      const s = g.current;
      if (e.pointerType === "touch") lastTouchTime.current = Date.now();
      if (s.id !== e.pointerId) return;
      s.id = -1;
      window.clearTimeout(s.longTimer);
      if (s.boosting) {
        s.boosting = false;
        const el = v();
        if (el) el.playbackRate = s.prevRate;
        setBoost(false);
        return;
      }
      if (e.type === "pointercancel" || e.type === "lostpointercapture") {
        s.mode = "none";
        setSwipeSeek(null);
        setIndicator(null);
        return;
      }
      if (s.mode === "hseek") {
        seekBy(s.delta);
        setSwipeSeek(null);
      } else if (s.mode === "vadj") {
        window.clearTimeout(s.indTimer);
        s.indTimer = window.setTimeout(() => setIndicator(null), 800);
      } else if (s.mode === "vswipe") {
        if (!isFullscreen && s.dy < -60) enter();
        else if (isFullscreen && s.dy > 60) exit();
      } else if (e.type === "pointerup") {
        const zone: Zone = s.rx < s.w / 3 ? "left" : s.rx > (2 * s.w) / 3 ? "right" : "center";
        handleTap(zone, s.ptype);
      }
      s.mode = "none";
    };

    // ---------- derived ----------
    const showUI = controls && !locked && started && !error && !boost;
    const VolIcon =
      muted || volume === 0 ? SpeakerSimpleSlash : volume < 0.5 ? SpeakerLow : SpeakerHigh;

    const btn =
      "player-tool relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white transition active:scale-95";

    return (
      <div
        ref={containerRef}
        className={`player-surface group/player relative w-full overflow-hidden bg-black text-white ${isFullscreen ? "h-full" : "aspect-video"} ${className}`}
        onContextMenu={(e) => e.preventDefault()}
        onMouseMove={onContainerMouseMove}
        data-controls-visible={showUI}
        data-glass={glassBlur ? "on" : "off"}
      >
        <video
          ref={videoRef}
          className="absolute inset-0 h-full w-full object-contain"
          poster={poster}
          playsInline
          preload="metadata"
          crossOrigin={isHls(activeSrc) ? "anonymous" : undefined}
          style={{ filter: brightness < 1 ? `brightness(${brightness})` : undefined }}
          onPlay={() => {
            setPlaying(true);
            playingRef.current = true;
            setBuffering(false);
            scheduleHide();
            cbs.current.onPlay?.();
          }}
          onPause={() => {
            setPlaying(false);
            playingRef.current = false;
            showControls();
            cbs.current.onPause?.();
          }}
          onWaiting={() => setBuffering(true)}
          onPlaying={() => setBuffering(false)}
        />
        {(usingBackup || (usingFallback && props.backupLabel)) && (
          <div
            className={`player-source-label player-tier-b pointer-events-none absolute left-3 top-3 z-20 rounded-lg px-2.5 py-1 text-[11px] font-medium text-white shadow-md ${isFullscreen && showUI ? "hidden" : ""}`}
          >
            {props.backupLabel ?? "Backup clip"}
          </div>
        )}

        {/* Gesture layer */}
        <div
          className="absolute inset-0 z-10 touch-none"
          data-player-gestures="true"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onLostPointerCapture={onPointerUp}
        />

        {/* Ripples for double-tap seek: sunset glass */}
        {ripple && (
          <div
            key={ripple.k}
            className={`pointer-events-none absolute inset-y-0 z-20 flex w-2/5 items-center justify-center overflow-hidden ${
              ripple.side === "left" ? "left-0 rounded-r-[50%]" : "right-0 rounded-l-[50%]"
            }`}
          >
            <span className="anim-ripple absolute h-40 w-40 rounded-full bg-[var(--p-accent)]/20" />
            <div className="seek-feedback relative flex flex-col items-center gap-1.5 text-sm font-semibold text-white">
              <span className="player-tier-b flex h-12 w-12 items-center justify-center rounded-full text-white shadow-lg">
                <Seek20Icon
                  direction={ripple.side === "left" ? "back" : "forward"}
                  className="h-6 w-6 text-white"
                />
              </span>
              <span className="tabular-nums font-mono text-xs tracking-wider text-white">
                {ripple.side === "left" ? "« " : "» "}
                {ripple.amount} seconds
              </span>
            </div>
          </div>
        )}

        {/* 2X Speed Boost Indicator: sunset accent */}
        {boost && (
          <div className="player-tier-b pointer-events-none absolute left-1/2 top-6 z-35 flex -translate-x-1/2 items-center gap-2 rounded-full px-4.5 py-2 text-xs sm:text-sm font-bold text-white shadow-xl animate-in fade-in zoom-in-95 duration-150">
            <FastForward
              weight="fill"
              className="h-4 w-4 sm:h-5 sm:w-5 text-[var(--p-accent)] animate-pulse"
            />
            <span className="font-mono tracking-wider text-white">2X SPEED</span>
          </div>
        )}

        {/* Swipe seek */}
        {swipeSeek !== null && (
          <div className="player-tier-b pointer-events-none absolute left-1/2 top-1/2 z-30 -translate-x-1/2 -translate-y-1/2 rounded-2xl px-5 py-3 text-center shadow-2xl">
            <div className="text-2xl font-bold tabular-nums text-white">
              {formatSigned(swipeSeek)}
            </div>
            <div className="text-xs text-[var(--p-muted)] tabular-nums">
              {formatTime((v()?.currentTime ?? 0) + swipeSeek)}
            </div>
          </div>
        )}

        {/* Volume / brightness indicator: sunset glass gradient */}
        {indicator && (
          <div
            className={`player-tier-b pointer-events-none absolute top-1/2 z-30 flex -translate-y-1/2 flex-col items-center gap-2 rounded-2xl px-3 py-4 shadow-xl ${indicator.type === "brightness" ? "left-8" : "right-8"}`}
          >
            {indicator.type === "brightness" ? (
              <Sun weight="bold" className="h-5 w-5 text-[var(--p-peach)]" />
            ) : (
              <SpeakerHigh weight="bold" className="h-5 w-5 text-[var(--p-peach)]" />
            )}
            <div className="relative h-28 w-1.5 overflow-hidden rounded-full bg-[var(--p-track)]">
              <div
                className="absolute inset-x-0 bottom-0"
                style={{ height: `${indicator.value * 100}%`, background: "var(--p-played)" }}
              />
            </div>
            <span className="text-xs tabular-nums text-white">
              {Math.round(indicator.value * 100)}
            </span>
          </div>
        )}

        {/* Big play (initial poster state): clean warm glass disc with sunset play button */}
        {!started && !error && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/30 p-4">
            <Button
              variant="player"
              aria-label="Play video"
              onClick={play}
              className="group/bigplay player-tier-b flex h-[72px] w-[72px] items-center justify-center rounded-full border border-white/20 text-white transition-all duration-150 cursor-pointer shadow-xl hover:scale-105 active:scale-95"
              style={{ boxShadow: "var(--p-glow-play)" }}
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--p-accent)] text-white shadow-md transition-transform duration-150 group-hover/bigplay:scale-105">
                <Play weight="fill" className="ml-0.5 h-6 w-6 text-white" />
              </div>
            </Button>
          </div>
        )}

        {/* Controls overlay */}
        <div className="player-controls pointer-events-none absolute inset-0 z-20">
          {/* Top bar */}
          <div
            inert={!showUI}
            className={`scrim-top absolute inset-x-0 top-0 flex items-center gap-2 px-safe pt-safe pb-8 transition-opacity duration-200 ${
              showUI ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
            }`}
            style={{
              background: "linear-gradient(180deg, rgba(0,0,0,0.70) 0%, transparent 100%)",
            }}
          >
            {isFullscreen && (
              <Button
                variant="player"
                className="player-tool player-tier-b h-10 w-10 rounded-full flex items-center justify-center text-white"
                aria-label="Exit fullscreen"
                onClick={exit}
              >
                <CaretDown weight="bold" className="h-5 w-5" />
              </Button>
            )}
            <div className={`min-w-0 flex-1 ${isFullscreen ? "" : "pl-3 pt-2"}`}>
              <div className="truncate text-sm font-semibold text-white">{title}</div>
              {isFullscreen && channel && (
                <div className="truncate text-xs text-[var(--p-muted)]">{channel}</div>
              )}
            </div>
            {isFullscreen && (
              <div className="flex items-center gap-2 pr-2 pt-2">
                <Button
                  variant="player"
                  className="player-tool player-tier-b h-10 w-10 rounded-full flex items-center justify-center text-white"
                  aria-label="Lock controls"
                  onClick={() => {
                    setLocked(true);
                    setSettingsOpen(false);
                    flash("Controls locked");
                  }}
                >
                  <LockSimple weight="bold" className="h-4 w-4" />
                </Button>
                <Button
                  variant="player"
                  className="player-tool player-tier-b h-10 w-10 rounded-full flex items-center justify-center text-white"
                  aria-label="Settings"
                  onClick={() => {
                    setSettingsOpen((o) => !o);
                    showControls();
                  }}
                >
                  <SlidersHorizontal weight="bold" className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>

          {/* Center controls: Back 20, Forward 20, Play/Pause, unified buffering spinner at the exact same coordinates */}
          <div className="player-center-zone pointer-events-none absolute inset-x-0 z-20 flex items-center justify-center gap-5 sm:gap-8">
            {/* Back 20 seconds button */}
            <Button
              variant="player"
              title="Back 20 seconds"
              aria-label="Back 20 seconds"
              inert={!showUI}
              className={`player-tool player-tier-b center-seek group/seek pointer-events-auto relative flex h-12 w-12 items-center justify-center rounded-full text-white transition-opacity duration-150 active:scale-95 ${
                showUI
                  ? "opacity-100 scale-100 pointer-events-auto"
                  : "opacity-0 scale-90 pointer-events-none"
              }`}
              onClick={() => {
                doStreak("left");
                showControls();
              }}
            >
              <Seek20Icon
                direction="back"
                className="h-6 w-6 text-white transition-transform group-hover/seek:-rotate-12"
              />
            </Button>

            {/* Center Play/Pause button with player-buffer layered at the exact same center position */}
            <div className="relative flex flex-col items-center justify-center">
              {buffering && started && !error && (
                <div
                  className="player-buffer pointer-events-auto absolute z-20 flex flex-col items-center justify-center animate-in fade-in duration-150"
                  data-player-buffering="true"
                  role="status"
                  aria-label="Loading"
                >
                  <BufferSpinner />
                  {bufferPhase === "long" && (
                    <span className="player-tier-b absolute -bottom-7 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10px] font-semibold text-white animate-in fade-in duration-150">
                      Buffering…
                    </span>
                  )}
                  {bufferPhase === "stalled" && (
                    <div className="player-tier-b absolute -bottom-14 flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-semibold text-white shadow-xl animate-in fade-in duration-150">
                      <span>Slow connection</span>
                      <Button
                        variant="player"
                        onClick={retry}
                        className="ml-1 rounded-md bg-white/20 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-white hover:text-black transition"
                      >
                        Retry
                      </Button>
                    </div>
                  )}
                </div>
              )}

              {/* Center Play/Pause: 64px sunset accent circle with white icon */}
              <Button
                variant="player"
                inert={!showUI}
                className={`player-tool center-play relative z-10 flex h-16 w-16 items-center justify-center rounded-full bg-[var(--p-accent)] text-white shadow-[var(--p-glow-play)] transition-all duration-150 active:scale-95 hover:bg-[var(--p-accent-hover)] ${
                  showUI
                    ? "opacity-100 scale-100 pointer-events-auto"
                    : "opacity-0 scale-90 pointer-events-none"
                }`}
                aria-label={playing ? "Pause" : "Play"}
                onClick={() => {
                  togglePlay();
                  showControls();
                }}
              >
                {playing ? (
                  <Pause weight="fill" className="!h-8 !w-8 text-white" />
                ) : (
                  <Play weight="fill" className="!h-8 !w-8 text-white ml-1" />
                )}
              </Button>
            </div>

            {/* Forward 20 seconds button */}
            <Button
              variant="player"
              title="Forward 20 seconds"
              aria-label="Forward 20 seconds"
              inert={!showUI}
              className={`player-tool player-tier-b center-seek group/seek pointer-events-auto relative flex h-12 w-12 items-center justify-center rounded-full text-white transition-opacity duration-150 active:scale-95 ${
                showUI
                  ? "opacity-100 scale-100 pointer-events-auto"
                  : "opacity-0 scale-90 pointer-events-none"
              }`}
              onClick={() => {
                doStreak("right");
                showControls();
              }}
            >
              <Seek20Icon
                direction="forward"
                className="h-6 w-6 text-white transition-transform group-hover/seek:rotate-12"
              />
            </Button>
          </div>

          {/* Bottom bar: floating Tier-A glass bar */}
          <div
            inert={!showUI}
            data-visible={showUI ? "true" : "false"}
            className={`player-bottom-zone absolute inset-x-0 bottom-0 px-2 sm:px-3 pb-2 transition-all duration-200 ${
              showUI ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
            } ${isFullscreen ? "pb-safe" : "pb-2"}`}
            onPointerMove={() => scheduleHide()}
          >
            <div className="player-tier-a flex flex-col gap-1.5 p-2 sm:p-2.5 shadow-2xl pointer-events-auto">
              {/* Row 1: Seek bar full width */}
              <SeekBar
                videoRef={videoRef}
                onScrub={(a) => {
                  scrubbing.current = a;
                  if (!a) scheduleHide();
                }}
              />

              {/* Row 2: Controls row */}
              <div className="flex h-10 items-center justify-between gap-1">
                {/* Left tools */}
                <div className="flex items-center gap-1 min-w-0">
                  <Button
                    variant="player"
                    className={`${btn} h-10 w-10 text-white hover:bg-white/15`}
                    aria-label={playing ? "Pause" : "Play"}
                    onClick={togglePlay}
                  >
                    {playing ? (
                      <Pause weight="fill" className="!h-5 !w-5 text-white" />
                    ) : (
                      <Play weight="fill" className="!h-5 !w-5 text-white ml-0.5" />
                    )}
                  </Button>

                  <Button
                    variant="player"
                    title="Back 20 seconds"
                    aria-label="Back 20 seconds"
                    className={`${btn} h-10 w-10 text-white hover:bg-white/15`}
                    onClick={() => {
                      seekBy(-SEEK_STEP);
                      showControls();
                    }}
                  >
                    <Seek20Icon direction="back" className="h-5 w-5 text-white" />
                  </Button>

                  <Button
                    variant="player"
                    title="Forward 20 seconds"
                    aria-label="Forward 20 seconds"
                    className={`${btn} h-10 w-10 text-white hover:bg-white/15`}
                    onClick={() => {
                      seekBy(SEEK_STEP);
                      showControls();
                    }}
                  >
                    <Seek20Icon direction="forward" className="h-5 w-5 text-white" />
                  </Button>

                  {onNext && (
                    <Button
                      variant="player"
                      className={`${btn} player-extra-control h-10 w-10 text-white hover:bg-white/15`}
                      aria-label="Next video"
                      onClick={onNext}
                    >
                      <SkipForward weight="fill" className="h-4 w-4 text-white" />
                    </Button>
                  )}

                  <div className="group/vol flex shrink-0 items-center">
                    <Button
                      variant="player"
                      className={`${btn} h-10 w-10 text-white hover:bg-white/15`}
                      title={muted ? "Unmute" : "Mute"}
                      aria-label={muted ? "Unmute" : "Mute"}
                      onClick={toggleMute}
                    >
                      <VolIcon weight="fill" className="h-5 w-5 text-white" />
                    </Button>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.01}
                      value={muted ? 0 : volume}
                      onChange={(e) => applyVolume(Number(e.target.value), false)}
                      aria-label="Volume"
                      className="player-volume player-volume-slider ml-1.5 w-16"
                    />
                  </div>

                  <div className="player-time ml-1 flex h-10 min-w-0 items-center">
                    <TimeDisplay videoRef={videoRef} />
                  </div>
                </div>

                {/* Right tools */}
                <div className="flex items-center gap-1">
                  <Button
                    variant="player"
                    className="player-tier-b h-8 px-2.5 rounded-full text-xs font-semibold text-white flex items-center gap-1 transition hover:bg-white/20 active:scale-95"
                    title="Playback speed"
                    aria-label="Playback speed"
                    onClick={() =>
                      setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length] ?? 1)
                    }
                  >
                    <Gauge weight="bold" className="player-speed-icon h-3.5 w-3.5" />
                    <span>{speed}x</span>
                  </Button>

                  {qualities.length > 0 && (
                    <Button
                      variant="player"
                      className="player-tier-b player-wide-control h-8 px-2.5 rounded-full text-xs font-medium text-white transition hover:bg-white/20 active:scale-95"
                      title="Quality"
                      aria-label="Quality"
                      onClick={() => {
                        setSettingsOpen(true);
                      }}
                    >
                      <span>{qualityLabel}</span>
                    </Button>
                  )}

                  {pipOk && (
                    <Button
                      variant="player"
                      className={`${btn} player-wide-control h-10 w-10 text-white hover:bg-white/15`}
                      aria-label="Picture in picture"
                      onClick={togglePip}
                    >
                      <PictureInPicture weight="fill" className="h-5 w-5 text-white" />
                    </Button>
                  )}

                  {onTheaterToggle && !isFullscreen && (
                    <Button
                      variant="player"
                      className={`${btn} player-extra-control h-10 w-10 text-white hover:bg-white/15 ${theater ? "bg-[var(--p-accent)] text-white hover:bg-[var(--p-accent-hover)]" : ""}`}
                      aria-label="Theater mode"
                      onClick={onTheaterToggle}
                    >
                      <Rectangle
                        weight={theater ? "fill" : "bold"}
                        className="h-5 w-5 text-white"
                      />
                    </Button>
                  )}

                  <Button
                    variant="player"
                    className={`${btn} h-10 w-10 text-white hover:bg-white/15 ${settingsOpen ? "bg-[var(--p-accent)] text-white hover:bg-[var(--p-accent-hover)]" : ""}`}
                    title="Settings"
                    aria-label="Settings"
                    aria-expanded={settingsOpen}
                    onClick={() => {
                      setSettingsOpen((o) => !o);
                      showControls();
                    }}
                  >
                    <SlidersHorizontal
                      weight="bold"
                      className={`h-5 w-5 transition-transform duration-200 ${settingsOpen ? "text-white rotate-45" : "text-white"}`}
                    />
                  </Button>

                  <Button
                    variant="player"
                    className={`${btn} h-10 w-10 text-white hover:bg-white/15`}
                    title={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
                    aria-label={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
                    onClick={toggleFs}
                  >
                    {isFullscreen ? (
                      <ArrowsIn weight="bold" className="h-5 w-5 text-white" />
                    ) : (
                      <ArrowsOut weight="bold" className="h-5 w-5 text-white" />
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Locked overlay */}
        {locked && (
          <div className="pointer-events-none absolute inset-0 z-30 flex items-start justify-center pt-6">
            <Button
              variant="player"
              className={`player-tier-b pointer-events-auto flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-white shadow-lg transition-opacity ${
                unlockFlash ? "opacity-100 ring-2 ring-white" : "opacity-60 hover:opacity-100"
              }`}
              onClick={() => {
                setLocked(false);
                showControls();
                flash("Controls unlocked");
              }}
              aria-label="Unlock controls"
            >
              <LockSimpleOpen weight="bold" className="h-4 w-4 text-white" />
              <span>Tap to unlock</span>
            </Button>
          </div>
        )}

        {/* Toast: Tier-B pill */}
        {toast && (
          <div
            key={toast.k}
            className="player-tier-b pointer-events-none absolute left-1/2 top-[18%] z-40 flex items-center gap-2 -translate-x-1/2 rounded-full px-4 py-1.5 text-xs font-semibold text-white shadow-xl animate-in fade-in zoom-in-95 duration-150"
          >
            <span>{toast.msg}</span>
          </div>
        )}

        {/* Settings popup/sheet */}
        {settingsOpen && (
          <SettingsMenu
            sheet={sheet}
            onClose={() => setSettingsOpen(false)}
            speed={speed}
            setSpeed={setSpeed}
            qualities={qualities}
            quality={quality}
            qualityLabel={qualityLabel}
            setQuality={setQuality}
            loop={loop}
            setLoop={(b) => {
              setLoop(b);
              flash(`Loop ${b ? "on" : "off"}`);
            }}
            autoplayNext={autoplayNext}
            setAutoplayNext={(b) => {
              setAutoplayNext(b);
              flash(`Autoplay ${b ? "on" : "off"}`);
            }}
            stableControls={stableControls}
            setStableControls={setStableControls}
            gestures={gestures}
            setGestures={(b) => {
              setGestures(b);
              flash(`Gestures ${b ? "on" : "off"}`);
            }}
            pauseHidden={pauseHidden}
            setPauseHidden={setPauseHidden}
            glassBlur={glassBlur}
            setGlassBlur={onToggleGlass}
          />
        )}

        {/* End: countdown */}
        {ended === "countdown" && nextItem && (
          <div
            className="absolute inset-0 z-40 flex items-center justify-center bg-black/60 p-4"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <div className="player-tier-b w-full max-w-sm rounded-2xl p-5 shadow-2xl">
              <div className="mb-4 flex items-center gap-3">
                <svg viewBox="0 0 36 36" className="h-12 w-12 -rotate-90 shrink-0">
                  <circle
                    cx="18"
                    cy="18"
                    r="16"
                    fill="none"
                    stroke="rgba(255,255,255,0.2)"
                    strokeWidth="3"
                  />
                  <circle
                    cx="18"
                    cy="18"
                    r="16"
                    fill="none"
                    stroke="#FFFFFF"
                    className="transition-[stroke-dashoffset] duration-1000 ease-linear"
                    strokeWidth="3"
                    strokeDasharray="100.5"
                    strokeDashoffset={100.5 * (countdown / 5)}
                    strokeLinecap="round"
                  />
                  <text
                    x="18"
                    y="22"
                    textAnchor="middle"
                    className="rotate-90 fill-white text-xs font-bold"
                    style={{ transformOrigin: "18px 18px" }}
                  >
                    {countdown}
                  </text>
                </svg>
                <div className="min-w-0">
                  <div className="text-xs font-medium text-[var(--p-muted)]">Up next</div>
                  <div className="truncate text-sm font-semibold text-white">{nextItem.title}</div>
                </div>
              </div>
              <div className="flex gap-2.5">
                <Button
                  variant="player"
                  className="player-tier-b h-11 flex-1 rounded-xl text-sm font-semibold text-white hover:bg-white/10"
                  onClick={() => setEnded("screen")}
                >
                  Cancel
                </Button>
                <Button
                  variant="player"
                  className="h-11 flex-1 rounded-xl bg-white text-sm font-semibold text-black shadow-lg hover:bg-white/90"
                  onClick={() => {
                    setEnded(null);
                    onNext?.();
                  }}
                >
                  Play now
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* End screen */}
        {ended === "screen" && (
          <div
            className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-4 bg-black/75 p-4"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <Button
              variant="player"
              className="flex h-11 items-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-black shadow-lg hover:bg-white/90 transition"
              onClick={() => {
                const el = v();
                if (el) el.currentTime = 0;
                play();
              }}
            >
              <ArrowCounterClockwise weight="bold" className="h-4 w-4" />
              <span>Replay</span>
            </Button>

            {recs.length > 0 && onSelect && (
              <div className="hidden w-full max-w-xl grid-cols-3 gap-3 sm:grid">
                {recs.map((r) => (
                  <Button
                    variant="player"
                    key={r.id}
                    onClick={() => onSelect(r)}
                    className="player-tier-b group flex flex-col overflow-hidden rounded-xl text-left shadow-lg transition hover:border-white/40"
                  >
                    <img
                      src={r.thumbnail}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="aspect-video w-full object-cover transition group-hover:scale-105"
                    />
                    <div className="truncate p-2.5 text-xs font-semibold text-white">{r.title}</div>
                  </Button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Error display */}
        {error && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/80 p-4">
            <div className="player-tier-b w-full max-w-xs rounded-2xl p-6 text-center shadow-2xl">
              <WarningCircle
                weight="bold"
                className="mx-auto mb-3 h-10 w-10 text-[var(--p-muted)]"
              />
              <div className="font-semibold text-white">Couldn't play this video</div>
              <div className="mt-1 truncate text-xs text-[var(--p-muted)]">{error}</div>
              <div className="mt-5 flex gap-2">
                <Button
                  variant="player"
                  className="h-11 flex-1 rounded-xl bg-white text-sm font-semibold text-black shadow-lg hover:bg-white/90"
                  onClick={retry}
                >
                  Retry
                </Button>
                {fallback && (
                  <Button
                    variant="player"
                    className="player-tier-b h-11 flex-1 rounded-xl text-sm font-semibold text-white hover:bg-white/10"
                    onClick={() => {
                      setError(null);
                      setUsingFallback(true);
                    }}
                  >
                    Try backup
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Shortcuts dialog */}
        {shortcuts && (
          <div
            className="absolute inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <div className="player-tier-b max-h-[85%] w-full max-w-md overflow-y-auto rounded-2xl p-5 shadow-2xl no-scrollbar">
              <div className="mb-3 flex items-center justify-between border-b border-white/15 pb-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <Keyboard weight="bold" className="h-5 w-5 text-white" />
                  <span>Keyboard shortcuts</span>
                </div>
                <Button
                  variant="player"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--p-muted)] hover:bg-white/10 hover:text-white"
                  aria-label="Close shortcuts"
                  onClick={() => setShortcuts(false)}
                >
                  <X weight="bold" className="h-4 w-4" />
                </Button>
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                {SHORTCUTS.map(([k, d]) => (
                  <div key={k} className="contents">
                    <kbd className="justify-self-start rounded-md border border-white/20 bg-white/10 px-2 py-0.5 font-mono text-white">
                      {k}
                    </kbd>
                    <span className="self-center text-[var(--p-muted)]">{d}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  },
);

const SHORTCUTS: [string, string][] = [
  ["Space / K", "Play / pause"],
  ["J / L", "Back / forward 20s"],
  ["← / →", "Back / forward 5s"],
  ["↑ / ↓", "Volume ±5%"],
  ["M", "Mute"],
  ["F", "Fullscreen"],
  ["T", "Theater mode"],
  ["I", "Picture-in-picture"],
  ["0–9", "Jump to 0–90%"],
  ["< / >", "Speed down / up"],
  ["Home / End", "Start / end"],
  ["N / P", "Next / previous"],
  ["?", "This dialog"],
];

function speedStep(cur: number, dir: 1 | -1) {
  const i = SPEEDS.findIndex((s) => s >= cur - 0.001);
  const base = i === -1 ? SPEEDS.length - 1 : i;
  return SPEEDS[clamp(base + dir, 0, SPEEDS.length - 1)] ?? 1;
}
