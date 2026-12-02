import { memo, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  CaretLeft,
  CaretRight,
  Check,
  EyeSlash,
  Gauge,
  HandTap,
  PushPin,
  PlayCircle,
  Repeat,
  SlidersHorizontal,
  Sparkle,
  Stack,
  X,
} from "@phosphor-icons/react";

export const SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

export interface QualityOption {
  value: number; // hls level index (-1 = auto) or mp4 source index
  label: string;
}

interface Props {
  sheet: boolean;
  onClose: () => void;
  speed: number;
  setSpeed: (s: number) => void;
  qualities: QualityOption[];
  quality: number;
  qualityLabel: string;
  setQuality: (q: number) => void;
  loop: boolean;
  setLoop: (b: boolean) => void;
  autoplayNext: boolean;
  setAutoplayNext: (b: boolean) => void;
  stableControls: boolean;
  setStableControls: (b: boolean) => void;
  gestures: boolean;
  setGestures: (b: boolean) => void;
  pauseHidden: boolean;
  setPauseHidden: (b: boolean) => void;
  glassBlur: boolean;
  setGlassBlur: (b: boolean) => void;
}

type Panel = "main" | "speed" | "quality";

function Toggle({ on }: { on: boolean }) {
  return (
    <span
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
        on ? "bg-[var(--p-accent)]" : "bg-white/20"
      }`}
    >
      <span
        className={`inline-block h-3.5 w-3.5 rounded-full transition-transform shadow-sm ${
          on ? "translate-x-4.5 bg-white" : "translate-x-0.5 bg-white/70"
        }`}
      />
    </span>
  );
}

function Row({
  icon,
  label,
  value,
  onClick,
  right,
}: {
  icon: React.ReactNode;
  label: string;
  value?: string;
  onClick: () => void;
  right?: React.ReactNode;
}) {
  return (
    <Button
      variant="player"
      onClick={onClick}
      className="flex h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-sm text-white transition hover:bg-white/10 focus-visible:ring-1 focus-visible:ring-white"
    >
      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 text-white">
        {icon}
      </span>
      <span className="flex-1 font-medium">{label}</span>
      {value && <span className="text-xs text-[var(--p-muted)]">{value}</span>}
      {right ?? <CaretRight className="h-4 w-4 text-[var(--p-muted)]" weight="bold" />}
    </Button>
  );
}

function SettingsMenuImpl(p: Props) {
  const [panel, setPanel] = useState<Panel>("main");
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !menuRef.current?.contains(event.target)) {
        p.onClose();
      }
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") p.onClose();
    };
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("keydown", escape);
    };
  }, [p.onClose]);

  const single = p.qualities.length <= 1;

  const heading = (
    <div className="mb-2 flex items-center justify-between border-b border-white/15 pb-2.5">
      <span className="flex items-center gap-2 px-1 text-sm font-semibold tracking-wide text-white">
        <SlidersHorizontal className="h-4 w-4 text-[var(--p-accent)]" weight="bold" /> Settings
      </span>
      <Button
        variant="player"
        className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--p-muted)] transition hover:bg-white/10 hover:text-white"
        aria-label="Close settings"
        onClick={p.onClose}
      >
        <X className="h-4 w-4" weight="bold" />
      </Button>
    </div>
  );

  const body =
    panel === "main" ? (
      <div className="space-y-1">
        <Row
          icon={<Gauge className="h-4 w-4" weight="bold" />}
          label="Playback speed"
          value={p.speed === 1 ? "Normal" : `${p.speed}x`}
          onClick={() => setPanel("speed")}
        />
        <Row
          icon={<Stack className="h-4 w-4" weight="bold" />}
          label="Quality"
          value={p.qualityLabel}
          onClick={() => setPanel("quality")}
        />
        <Row
          icon={<Repeat className="h-4 w-4" weight="bold" />}
          label="Loop video"
          onClick={() => p.setLoop(!p.loop)}
          right={<Toggle on={p.loop} />}
        />
        <Row
          icon={<PlayCircle className="h-4 w-4" weight="bold" />}
          label="Autoplay next"
          onClick={() => p.setAutoplayNext(!p.autoplayNext)}
          right={<Toggle on={p.autoplayNext} />}
        />
        <Row
          icon={<PushPin className="h-4 w-4" weight="bold" />}
          label="Stay visible controls"
          onClick={() => p.setStableControls(!p.stableControls)}
          right={<Toggle on={p.stableControls} />}
        />
        <Row
          icon={<HandTap className="h-4 w-4" weight="bold" />}
          label="Touch gestures"
          onClick={() => p.setGestures(!p.gestures)}
          right={<Toggle on={p.gestures} />}
        />
        <Row
          icon={<EyeSlash className="h-4 w-4" weight="bold" />}
          label="Pause when tab hidden"
          onClick={() => p.setPauseHidden(!p.pauseHidden)}
          right={<Toggle on={p.pauseHidden} />}
        />
        <Row
          icon={<Sparkle className="h-4 w-4" weight="bold" />}
          label="Glass blur"
          value={p.glassBlur ? "On" : "Off"}
          onClick={() => p.setGlassBlur(!p.glassBlur)}
          right={<Toggle on={p.glassBlur} />}
        />
      </div>
    ) : (
      <div>
        <Button
          variant="player"
          onClick={() => setPanel("main")}
          className="mb-1.5 flex h-10 w-full items-center gap-2 border-b border-white/15 px-1 text-sm font-semibold text-white transition hover:bg-white/10"
        >
          <CaretLeft className="h-4 w-4" weight="bold" />
          <span>{panel === "speed" ? "Playback speed" : "Quality"}</span>
        </Button>
        <div className="max-h-64 overflow-y-auto no-scrollbar space-y-0.5">
          {panel === "speed"
            ? SPEEDS.map((s) => (
                <Button
                  variant="player"
                  key={s}
                  onClick={() => p.setSpeed(s)}
                  className={`flex h-11 w-full items-center gap-3 rounded-xl px-3 text-sm transition ${
                    p.speed === s
                      ? "bg-[var(--p-accent-soft)] text-white border border-[var(--p-accent)]/40 font-semibold shadow-sm"
                      : "text-white hover:bg-white/10 border border-transparent"
                  }`}
                >
                  <Check
                    className={`h-4 w-4 ${p.speed === s ? "text-[var(--p-accent)]" : "invisible"}`}
                    weight="bold"
                  />
                  <span>{s === 1 ? "Normal (1x)" : `${s}x`}</span>
                </Button>
              ))
            : p.qualities.map((q) => (
                <Button
                  variant="player"
                  key={q.value}
                  disabled={single}
                  onClick={() => p.setQuality(q.value)}
                  className={`flex h-11 w-full items-center gap-3 rounded-xl px-3 text-sm transition ${
                    p.quality === q.value
                      ? "bg-[var(--p-accent-soft)] text-white border border-[var(--p-accent)]/40 font-semibold shadow-sm"
                      : "text-white hover:bg-white/10 border border-transparent"
                  } ${single ? "opacity-40" : ""}`}
                >
                  <Check
                    className={`h-4 w-4 ${p.quality === q.value ? "text-[var(--p-accent)]" : "invisible"}`}
                    weight="bold"
                  />
                  <span>{q.value === -1 && p.quality === -1 ? p.qualityLabel : q.label}</span>
                </Button>
              ))}
          {panel === "speed" && (
            <div className="mt-2 rounded-xl bg-white/5 p-3 border border-white/10">
              <div className="mb-2 flex items-center justify-between text-xs text-[var(--p-muted)]">
                <span>Fine-tune speed</span>
                <span className="font-semibold text-white tabular-nums">{p.speed.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min={0.25}
                max={3}
                step={0.05}
                value={p.speed}
                onChange={(e) => p.setSpeed(Number(e.target.value))}
                className="h-1.5 w-full cursor-pointer accent-[var(--p-accent)]"
                aria-label="Custom speed"
              />
            </div>
          )}
        </div>
      </div>
    );

  if (p.sheet) {
    return (
      <div className="fixed inset-0 z-50 flex items-end" onPointerDown={(e) => e.stopPropagation()}>
        {/* Dim backdrop: black 40% */}
        <div className="absolute inset-0 bg-black/40" aria-hidden="true" onClick={p.onClose} />
        <div
          ref={menuRef}
          role="dialog"
          aria-label="Player settings"
          className="relative max-h-[85dvh] w-full overflow-y-auto rounded-t-3xl border-t border-[var(--p-border)] bg-[var(--p-glass-solid)] px-4 pb-safe pt-3 shadow-2xl no-scrollbar animate-in slide-in-from-bottom duration-200"
        >
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/30" />
          {heading}
          {body}
        </div>
      </div>
    );
  }

  return (
    <div
      ref={menuRef}
      role="dialog"
      aria-label="Player settings"
      className="player-tier-a absolute bottom-16 right-4 z-40 max-h-[calc(100%_-_80px)] w-72 overflow-y-auto rounded-[20px] p-3 shadow-2xl origin-bottom-right animate-in fade-in zoom-in-95 duration-150"
      onPointerDown={(e) => e.stopPropagation()}
    >
      {heading}
      {body}
    </div>
  );
}

export const SettingsMenu = memo(SettingsMenuImpl);
