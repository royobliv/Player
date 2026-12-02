import { memo, useEffect, useRef, useState, type RefObject } from "react";
import { clamp, formatTime } from "@/lib/format";

interface Props {
  videoRef: RefObject<HTMLVideoElement | null>;
  onScrub?: (active: boolean) => void;
}

/** Self-updating seek bar: subscribes to the video directly so the rest of the player doesn't re-render on time updates. */
function SeekBarImpl({ videoRef, onScrub }: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [t, setT] = useState({ cur: 0, dur: 0, buf: 0 });
  const [hoverX, setHoverX] = useState<number | null>(null);
  const [drag, setDrag] = useState<number | null>(null);
  const dragRef = useRef<number | null>(null);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    let raf = 0;
    const read = () => {
      const buf = v.buffered.length ? v.buffered.end(v.buffered.length - 1) : 0;
      setT((p) =>
        p.cur === v.currentTime && p.dur === v.duration && p.buf === buf
          ? p
          : { cur: v.currentTime, dur: v.duration || 0, buf },
      );
    };
    const loop = () => {
      read();
      raf = requestAnimationFrame(loop);
    };
    const start = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(loop);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      read();
    };
    const evs = ["loadedmetadata", "durationchange", "seeked", "progress", "timeupdate", "emptied"];
    evs.forEach((e) => v.addEventListener(e, read));
    v.addEventListener("play", start);
    v.addEventListener("pause", stop);
    if (!v.paused) start();
    read();
    return () => {
      cancelAnimationFrame(raf);
      evs.forEach((e) => v.removeEventListener(e, read));
      v.removeEventListener("play", start);
      v.removeEventListener("pause", stop);
    };
  }, [videoRef]);

  const dur = Number.isFinite(t.dur) ? t.dur : 0;
  const ratioAt = (clientX: number) => {
    const r = trackRef.current?.getBoundingClientRect();
    if (!r || !r.width) return 0;
    return clamp((clientX - r.left) / r.width);
  };

  const onDown = (e: React.PointerEvent) => {
    if (!dur) return;
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const r = ratioAt(e.clientX);
    dragRef.current = r;
    setDrag(r);
    onScrub?.(true);
  };
  const onMove = (e: React.PointerEvent) => {
    const r = ratioAt(e.clientX);
    setHoverX(r);
    if (dragRef.current !== null) {
      dragRef.current = r;
      setDrag(r);
    }
  };
  const onUp = () => {
    const v = videoRef.current;
    if (dragRef.current !== null && v && dur) v.currentTime = dragRef.current * dur;
    dragRef.current = null;
    setDrag(null);
    onScrub?.(false);
  };

  const played = drag !== null ? drag : dur ? t.cur / dur : 0;
  const buffered = dur ? clamp(t.buf / dur) : 0;
  const tip = drag ?? hoverX;
  const active = drag !== null;

  return (
    <div
      className="group/seek relative flex h-6 w-full cursor-pointer items-center touch-none px-1 before:absolute before:inset-x-0 before:-inset-y-3.5 before:content-['']"
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onPointerLeave={() => setHoverX(null)}
      role="slider"
      tabIndex={0}
      aria-label="Seek"
      aria-valuemin={0}
      aria-valuemax={Math.round(dur)}
      aria-valuenow={Math.round(t.cur)}
      aria-valuetext={`${formatTime(t.cur)} of ${formatTime(dur)}`}
      onKeyDown={(e) => {
        const v = videoRef.current;
        if (!v) return;
        if (e.key === "ArrowRight") v.currentTime = Math.min(dur, v.currentTime + 5);
        else if (e.key === "ArrowLeft") v.currentTime = Math.max(0, v.currentTime - 5);
        else return;
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      <div
        ref={trackRef}
        className={`relative w-full rounded-full bg-[var(--p-track)] transition-[height] duration-150 ${
          active ? "h-[5px]" : "h-[3px] group-hover/seek:h-[5px]"
        }`}
      >
        {/* Buffered progress */}
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-[var(--p-buffer)] transition-[width] duration-150"
          style={{ width: `${buffered * 100}%` }}
        />
        {/* Played progress (sunset gradient) */}
        <div
          className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-150"
          style={{ width: `${played * 100}%`, background: "var(--p-played)" }}
        />
        {/* Thumb (white circle with accent ring and sunset glow) */}
        <div
          className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#FFFFFF] border-2 border-[var(--p-accent)] shadow-[var(--p-glow-thumb)] transition-[width,height,transform] duration-150 ${
            active ? "h-4 w-4 scale-110" : "h-3 w-3 group-hover/seek:h-4 group-hover/seek:w-4"
          }`}
          style={{ left: `clamp(6px, ${played * 100}%, calc(100% - 6px))` }}
        />
      </div>

      {/* Hover/drag time tooltip: Tier-B pill */}
      {tip !== null && dur > 0 && (
        <div
          className="player-tier-b pointer-events-none absolute bottom-7 -translate-x-1/2 rounded-lg px-2 py-0.5 text-[11px] font-semibold tabular-nums text-white"
          style={{ left: `clamp(24px, ${tip * 100}%, calc(100% - 24px))` }}
        >
          {formatTime(tip * dur)}
        </div>
      )}
    </div>
  );
}

export const SeekBar = memo(SeekBarImpl);

function TimeDisplayImpl({ videoRef }: { videoRef: RefObject<HTMLVideoElement | null> }) {
  const [s, setS] = useState({ cur: 0, dur: 0 });
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const r = () =>
      setS((p) => {
        const cur = Math.floor(v.currentTime);
        const dur = v.duration;
        return p.cur === cur && p.dur === dur ? p : { cur, dur };
      });
    const evs = ["timeupdate", "loadedmetadata", "durationchange", "seeked", "emptied"];
    evs.forEach((e) => v.addEventListener(e, r));
    r();
    return () => evs.forEach((e) => v.removeEventListener(e, r));
  }, [videoRef]);
  const live = s.dur === Infinity;
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold tabular-nums text-white sm:text-[13px]">
      {live ? (
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-white animate-pulse" /> LIVE
        </span>
      ) : (
        <>
          <span className="text-white">{formatTime(s.cur)}</span>
          <span className="text-[var(--p-muted)]">/</span>
          <span className="text-[var(--p-muted)]">{formatTime(s.dur || 0)}</span>
        </>
      )}
    </span>
  );
}
export const TimeDisplay = memo(TimeDisplayImpl);
