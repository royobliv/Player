import { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  CaretDown,
  CaretLeft,
  CaretRight,
  Check,
  ClockAfternoon,
  Code,
  Compass,
  HandTap,
  Keyboard,
  LinkSimple,
  Moon,
  Repeat,
  Sun,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { PiratesPlayer } from "@/components/player/PiratesPlayer";
import { BrandLogo } from "@/components/player/icons";
import { VideoThumbnail } from "@/components/VideoThumbnail";
import { demoVideos } from "@/data/demoVideos";
import { useTheme } from "@/hooks/useTheme";
import type { VideoItem } from "@/lib/sources";

type TabKey = "upnext" | "integrate" | "shortcuts";

export function Watch({ videoId, startAt }: { videoId: string; startAt?: number | undefined }) {
  const video = demoVideos.find((v) => v.id === videoId) ?? demoVideos[0];
  const navigate = useNavigate({ from: "/" });
  const { isDark, cycle, mode } = useTheme();

  const [theater, setTheater] = useState(false);
  const [loop, setLoop] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [fullTitle, setFullTitle] = useState(false);
  const [autoplay, setAutoplay] = useState(false);
  const [activeTab, setActiveTab] = useState<TabKey>("upnext");
  const [currentTime, setCurrentTime] = useState(0);

  // Copy feedbacks
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedTimeLink, setCopiedTimeLink] = useState(false);
  const [copiedEmbed, setCopiedEmbed] = useState(false);
  const [copiedReact, setCopiedReact] = useState(false);

  const tabsRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);

  const index = video ? demoVideos.indexOf(video) : -1;

  const select = useCallback(
    (v: VideoItem) => {
      setAutoplay(true);
      setExpanded(false);
      setFullTitle(false);
      void navigate({ search: { v: v.id, t: undefined } });
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [navigate],
  );

  const advance = useCallback(
    (offset: number) => {
      if (index === -1) return;
      const next = demoVideos[(index + offset + demoVideos.length) % demoVideos.length];
      if (next) select(next);
    },
    [index, select],
  );

  if (!video) return null;

  const copyToClipboard = (text: string, setter: (val: boolean) => void) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
      setter(true);
      window.setTimeout(() => setter(false), 2000);
    }
  };

  const handleCopyLink = () => {
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}/?v=${video.id}`
        : `/?v=${video.id}`;
    copyToClipboard(url, setCopiedLink);
  };

  const handleCopyTimeLink = () => {
    const t = Math.floor(currentTime);
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}/?v=${video.id}&t=${t}`
        : `/?v=${video.id}&t=${t}`;
    copyToClipboard(url, setCopiedTimeLink);
  };

  const handleScrollToIntegrate = () => {
    setActiveTab("integrate");
    tabsRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const scrollRail = (dir: "left" | "right") => {
    if (railRef.current) {
      const delta = dir === "left" ? -320 : 320;
      railRef.current.scrollBy({ left: delta, behavior: "smooth" });
    }
  };

  const embedSnippet = `<iframe
  src="${typeof window !== "undefined" ? window.location.origin : ""}/embed?src=${encodeURIComponent(video.src)}&title=${encodeURIComponent(video.title)}&autoplay=0&theme=dark"
  width="100%"
  height="480"
  allow="autoplay; fullscreen; picture-in-picture"
  allowfullscreen
  style="border:0; border-radius:16px; overflow:hidden;"
></iframe>`;

  const reactSnippet = `import { PiratesPlayer } from "@/components/player/PiratesPlayer";

export function CustomVideoPlayer() {
  return (
    <PiratesPlayer
      src="${video.src}"
      title="${video.title}"
      poster="${video.thumbnail}"
      loop={false}
      autoplay={false}
      theater={false}
    />
  );
}`;

  return (
    <div className="page-bg relative min-h-screen text-foreground antialiased selection:bg-primary selection:text-primary-foreground">
      {/* Ambient background orbs: static blurred pirate orange & brown */}
      <div
        className="pointer-events-none fixed -top-32 left-1/2 -z-10 h-[500px] w-[700px] -translate-x-1/2 rounded-full opacity-35 blur-[120px] transition-opacity"
        style={{ background: "radial-gradient(circle, var(--orb) 0%, transparent 70%)" }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none fixed top-[400px] right-[10%] -z-10 h-[400px] w-[450px] rounded-full opacity-20 blur-[130px]"
        style={{ background: "radial-gradient(circle, var(--brown) 0%, transparent 75%)" }}
        aria-hidden="true"
      />

      {/* Floating Slim Glass Header */}
      <header className="sticky top-2 sm:top-3 z-30 mx-auto max-w-[1400px] px-3 sm:px-6 pointer-events-none mb-2 sm:mb-3">
        <div className="flex h-14 items-center justify-between gap-3 rounded-2xl border border-border/80 bg-surface/85 px-4 shadow-lg backdrop-blur-md sm:h-16 sm:px-6 pointer-events-auto">
          {/* Logo & Brand Title */}
          <a
            href="/"
            aria-label="Pirates of the Study home"
            className="group flex min-w-0 items-center gap-2.5 sm:gap-3.5 focus-visible:ring-1 focus-visible:ring-primary rounded-xl p-1"
          >
            <BrandLogo className="h-9 w-9 sm:h-10 sm:w-10 shrink-0 transition-transform duration-200 group-hover:scale-105" />
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-brand truncate text-2xl sm:text-3xl text-foreground tracking-wide leading-none">
                Pirates of the Study
              </span>
              <span className="hidden sm:inline-flex items-center rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-primary">
                Player
              </span>
            </div>
          </a>

          {/* Right Header Controls */}
          <div className="flex items-center gap-2 sm:gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={handleScrollToIntegrate}
              className="shine hidden sm:inline-flex h-9 items-center gap-1.5 rounded-xl border-border/80 bg-surface-elevated/70 px-3.5 text-xs font-semibold text-foreground hover:border-primary/50 hover:bg-surface-elevated"
            >
              <Code className="h-4 w-4 text-primary" weight="bold" />
              <span>Integrate</span>
            </Button>

            <Button
              variant="outline"
              size="icon"
              className="shine h-10 w-10 sm:h-11 sm:w-11 rounded-xl border-border/80 bg-surface-elevated/80 text-foreground transition-all hover:border-primary/50 hover:text-primary"
              onClick={cycle}
              aria-label={`Change theme, currently ${mode}`}
              title={`Theme: ${mode}`}
            >
              {isDark ? (
                <Sun className="h-5 w-5 text-peach" weight="bold" />
              ) : (
                <Moon className="h-5 w-5 text-primary" weight="bold" />
              )}
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="mx-auto max-w-[1400px] px-0 sm:px-6 pt-3 sm:pt-6 pb-16">
        {/* Theater Stage Section */}
        <section
          className={`relative transition-all duration-300 ${
            theater ? "max-w-full" : "max-w-[1400px]"
          }`}
        >
          {/* Desktop Breadcrumb Pill */}
          <div className="hidden sm:flex mb-2.5 items-center justify-between px-1">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary">
              <span className="h-2 w-2 rounded-full bg-primary shadow-[0_0_8px_var(--color-primary)]" />
              <span className="font-eyebrow">Now Showing</span>
              <span className="font-mono text-muted-foreground">
                / {String(index + 1).padStart(2, "0")}
              </span>
            </div>
            <div className="text-xs text-muted-foreground">
              Total <span className="font-semibold text-foreground">{demoVideos.length}</span> films
            </div>
          </div>

          {/* Player Container Stage */}
          <div className="overflow-hidden sm:rounded-3xl border-y sm:border border-border/60 bg-black shadow-[0_12px_40px_rgba(0,0,0,0.4),0_0_32px_oklch(0.70_0.19_45/0.12)]">
            <PiratesPlayer
              src={video.src}
              fallbackSrc={video.fallbackSrc}
              backupSrc={video.backupSrc}
              backupLabel={video.backupLabel}
              title={video.title}
              poster={video.thumbnail}
              channel={video.channel}
              startAt={startAt}
              autoplay={autoplay}
              loop={loop}
              playlist={demoVideos}
              onNext={() => advance(1)}
              onPrev={() => advance(-1)}
              onSelect={select}
              theater={theater}
              onTheaterToggle={() => setTheater((t) => !t)}
              onLoopChange={setLoop}
              onTimeUpdate={(t) => setCurrentTime(t)}
            />
          </div>
        </section>

        {/* Video Info Block (Under the Stage) */}
        <section className="mt-5 px-4 sm:px-0">
          <div className="rounded-2xl border border-border/80 bg-surface/90 p-5 sm:p-6 shadow-sm backdrop-blur-sm">
            {/* Title & Channel Row */}
            <div className="flex flex-col gap-2">
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight text-foreground">
                <Button
                  variant="ghost"
                  onClick={() => setFullTitle(!fullTitle)}
                  className={`h-auto w-full justify-start whitespace-normal p-0 text-left font-bold tracking-tight text-foreground hover:bg-transparent hover:text-primary transition-colors ${
                    fullTitle ? "" : "line-clamp-2"
                  }`}
                >
                  {video.title}
                </Button>
              </h1>

              {/* Meta details row */}
              <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs text-muted-foreground pt-1">
                <div className="flex items-center gap-2 rounded-full border border-border bg-surface-elevated px-3 py-1 text-foreground font-medium">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary/20 text-[10px] font-bold text-primary">
                    P
                  </span>
                  <span>{video.channel || "Pirates of the Study"}</span>
                </div>
                <span className="text-border">•</span>
                <span>{video.uploaded || "Uploaded recently"}</span>
                <span className="text-border">•</span>
                <span className="rounded-md bg-secondary/60 px-2 py-0.5 font-mono text-[11px] font-semibold text-secondary-foreground">
                  {video.duration}
                </span>
              </div>
            </div>

            {/* Action Chips Row (Horizontal Scroll, No Scrollbar) */}
            <div className="no-scrollbar mt-4 flex items-center gap-2 overflow-x-auto py-1">
              <Button
                variant="outline"
                size="sm"
                onClick={handleCopyLink}
                className="shine h-9 shrink-0 gap-1.5 rounded-full border-border bg-surface-elevated/70 px-3.5 text-xs font-semibold text-foreground hover:border-primary/60 hover:text-primary"
              >
                {copiedLink ? (
                  <Check className="h-4 w-4 text-success" weight="bold" />
                ) : (
                  <LinkSimple className="h-4 w-4 text-peach" weight="bold" />
                )}
                <span>{copiedLink ? "Copied Link!" : "Copy link"}</span>
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={handleCopyTimeLink}
                className="shine h-9 shrink-0 gap-1.5 rounded-full border-border bg-surface-elevated/70 px-3.5 text-xs font-semibold text-foreground hover:border-primary/60 hover:text-primary"
              >
                {copiedTimeLink ? (
                  <Check className="h-4 w-4 text-success" weight="bold" />
                ) : (
                  <ClockAfternoon className="h-4 w-4 text-peach" weight="bold" />
                )}
                <span>{copiedTimeLink ? "Copied at Timestamp!" : "Timestamp link"}</span>
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setLoop(!loop)}
                className={`shine h-9 shrink-0 gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition ${
                  loop
                    ? "border-primary bg-primary/15 text-primary"
                    : "border-border bg-surface-elevated/70 text-foreground hover:border-primary/60"
                }`}
              >
                <Repeat className="h-4 w-4" weight={loop ? "fill" : "bold"} />
                <span>{loop ? "Looping: ON" : "Loop video"}</span>
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={handleScrollToIntegrate}
                className="shine h-9 shrink-0 gap-1.5 rounded-full border-border bg-surface-elevated/70 px-3.5 text-xs font-semibold text-foreground hover:border-primary/60 hover:text-primary"
              >
                <Code className="h-4 w-4 text-peach" weight="bold" />
                <span>Embed Code</span>
              </Button>
            </div>

            {/* Collapsible Description */}
            <div className="mt-4 border-t border-border/70 pt-4">
              <p
                className={`text-sm leading-relaxed text-muted-foreground ${
                  expanded ? "" : "line-clamp-2"
                }`}
              >
                {video.description}
              </p>
              {expanded && (
                <div className="mt-3 text-xs leading-relaxed text-muted-foreground/80 border-t border-border/40 pt-2">
                  <p>
                    All videos presented are open-source and belong to their respective creators.
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-peach">Stream URL: {video.src}</p>
                </div>
              )}
              <Button
                variant="ghost"
                size="sm"
                className="mt-1.5 h-8 p-0 text-xs font-semibold text-primary hover:bg-transparent hover:text-primary-hover"
                onClick={() => setExpanded(!expanded)}
              >
                <span>{expanded ? "Show less" : "…more details"}</span>
                <CaretDown
                  className={`ml-1 h-3.5 w-3.5 transition-transform duration-200 ${expanded ? "rotate-180" : ""}`}
                  weight="bold"
                />
              </Button>
            </div>
          </div>
        </section>

        {/* Segmented Glass Tabs Section */}
        <section ref={tabsRef} className="mt-8 px-4 sm:px-0">
          {/* Tab buttons bar */}
          <div className="sticky top-20 z-30 flex items-center justify-between border-b border-border bg-background/90 py-2 backdrop-blur-md">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setActiveTab("upnext")}
                className={`shine relative rounded-xl px-4 py-2 text-sm font-semibold transition-all ${
                  activeTab === "upnext"
                    ? "bg-primary text-[#161316] shadow-glow"
                    : "text-muted-foreground hover:bg-surface-elevated hover:text-foreground"
                }`}
              >
                Up next
                <span
                  className={`ml-2 rounded-full px-1.5 py-0.2 text-[10px] ${activeTab === "upnext" ? "bg-black/20 text-[#161316]" : "bg-surface-elevated text-muted-foreground"}`}
                >
                  {demoVideos.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("integrate")}
                className={`shine relative rounded-xl px-4 py-2 text-sm font-semibold transition-all ${
                  activeTab === "integrate"
                    ? "bg-primary text-[#161316] shadow-glow"
                    : "text-muted-foreground hover:bg-surface-elevated hover:text-foreground"
                }`}
              >
                Integrate
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("shortcuts")}
                className={`shine relative rounded-xl px-4 py-2 text-sm font-semibold transition-all ${
                  activeTab === "shortcuts"
                    ? "bg-primary text-[#161316] shadow-glow"
                    : "text-muted-foreground hover:bg-surface-elevated hover:text-foreground"
                }`}
              >
                Shortcuts & Gestures
              </button>
            </div>

            {/* Desktop Carousel Arrows (only in Up next tab) */}
            {activeTab === "upnext" && (
              <div className="hidden lg:flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="icon"
                  className="shine h-9 w-9 rounded-xl border-border bg-surface-elevated text-foreground hover:border-primary"
                  onClick={() => scrollRail("left")}
                  aria-label="Scroll left"
                >
                  <CaretLeft className="h-4 w-4" weight="bold" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="shine h-9 w-9 rounded-xl border-border bg-surface-elevated text-foreground hover:border-primary"
                  onClick={() => scrollRail("right")}
                  aria-label="Scroll right"
                >
                  <CaretRight className="h-4 w-4" weight="bold" />
                </Button>
              </div>
            )}
          </div>

          {/* TAB 1: UP NEXT */}
          {activeTab === "upnext" && (
            <div className="mt-6">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <span className="font-eyebrow text-xs font-semibold uppercase tracking-wider text-primary">
                    The Collection
                  </span>
                  <h2 className="text-xl font-bold tracking-tight text-foreground">
                    Explore All Films
                  </h2>
                </div>
              </div>

              {/* Desktop (>= 1024px): Horizontal Snap Carousel Rail */}
              <div
                ref={railRef}
                className="hidden lg:flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4 pt-1 no-scrollbar scroll-smooth"
              >
                {demoVideos.map((item, i) => {
                  const isActive = video.id === item.id;
                  return (
                    <div key={item.id} className="w-[300px] shrink-0 snap-start">
                      <button
                        type="button"
                        onClick={() => select(item)}
                        aria-label={`Watch ${item.title}`}
                        aria-current={isActive ? "true" : undefined}
                        className={`shine group flex h-full w-full flex-col overflow-hidden rounded-2xl border text-left transition-all duration-200 hover:-translate-y-1 hover:shadow-xl ${
                          isActive
                            ? "border-primary ring-2 ring-primary bg-surface-elevated shadow-[0_0_20px_oklch(0.70_0.19_45/0.25)]"
                            : "border-border/80 bg-surface/90 hover:border-primary/50 hover:bg-surface-elevated"
                        }`}
                      >
                        {/* 16:9 Thumbnail Image */}
                        <div className="relative aspect-video w-full overflow-hidden bg-surface-elevated">
                          <VideoThumbnail
                            src={item.thumbnail}
                            title={item.title}
                            className="h-full w-full"
                          />
                          <span className="absolute bottom-2 right-2 rounded-md bg-black/80 px-2 py-0.5 font-mono text-[11px] font-semibold text-white backdrop-blur-md">
                            {item.duration}
                          </span>
                          {isActive && (
                            <div className="absolute bottom-2 left-2 flex h-5 items-end gap-0.5 rounded-md bg-black/80 px-2 py-1 backdrop-blur-md">
                              {[0, 1, 2].map((n) => (
                                <span
                                  key={n}
                                  className="eq-bar h-3.5 w-1 rounded-full bg-primary"
                                  style={{ animationDelay: `${n * 150}ms` }}
                                />
                              ))}
                              <span className="ml-1 text-[10px] font-bold uppercase tracking-wider text-primary">
                                Playing
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Card Content */}
                        <div className="flex flex-1 flex-col justify-between p-4">
                          <div>
                            <div className="flex items-center gap-2 text-[11px] font-semibold text-muted-foreground">
                              <span>#{String(i + 1).padStart(2, "0")}</span>
                              <span>•</span>
                              <span className="truncate">{item.channel}</span>
                            </div>
                            <h3 className="mt-1.5 line-clamp-2 text-sm font-bold leading-snug text-foreground transition-colors group-hover:text-primary">
                              {item.title}
                            </h3>
                          </div>
                          <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground border-t border-border/40 pt-2.5">
                            <span>{item.uploaded}</span>
                            {isActive ? (
                              <span className="font-semibold text-primary">Now playing</span>
                            ) : (
                              <span className="text-peach group-hover:underline">Play film →</span>
                            )}
                          </div>
                        </div>
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Mobile / Tablet (< 1024px): Vertical List (YouTube-style) */}
              <div className="flex flex-col gap-3 lg:hidden">
                {demoVideos.map((item, i) => {
                  const isActive = video.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => select(item)}
                      aria-label={`Watch ${item.title}`}
                      aria-current={isActive ? "true" : undefined}
                      className={`shine group flex w-full items-center gap-3 rounded-2xl border p-2.5 text-left transition-all ${
                        isActive
                          ? "border-primary/60 bg-primary/10 shadow-sm"
                          : "border-border/70 bg-surface/90 hover:bg-surface-elevated"
                      }`}
                    >
                      {/* Left Thumbnail (38%, max 150px) */}
                      <div className="relative w-[38%] max-w-[150px] shrink-0 overflow-hidden rounded-xl bg-surface-elevated">
                        <VideoThumbnail
                          src={item.thumbnail}
                          title={item.title}
                          className="aspect-video w-full"
                        />
                        <span className="absolute bottom-1 right-1 rounded bg-black/85 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                          {item.duration}
                        </span>
                        {isActive && (
                          <div className="absolute bottom-1 left-1 flex h-4 items-end gap-0.5 rounded bg-black/80 px-1 py-0.5">
                            {[0, 1, 2].map((n) => (
                              <span
                                key={n}
                                className="eq-bar h-2.5 w-0.5 rounded-full bg-primary"
                                style={{ animationDelay: `${n * 150}ms` }}
                              />
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Right Details */}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
                          <span>{String(i + 1).padStart(2, "0")}</span>
                          <span>•</span>
                          <span className="truncate">{item.channel}</span>
                        </div>
                        <h3 className="mt-1 line-clamp-2 text-xs sm:text-sm font-semibold leading-snug text-foreground group-hover:text-primary">
                          {item.title}
                        </h3>
                        <div className="mt-1.5 flex items-center gap-2 text-[11px] text-muted-foreground">
                          {isActive ? (
                            <span className="font-semibold text-primary">Now playing</span>
                          ) : (
                            <span>{item.uploaded}</span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: INTEGRATE */}
          {activeTab === "integrate" && (
            <div className="mt-6 space-y-6">
              <div>
                <span className="font-eyebrow text-xs font-semibold uppercase tracking-wider text-primary">
                  Developer Integration
                </span>
                <h2 className="text-xl font-bold tracking-tight text-foreground">
                  Embed & API Reference
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Easily embed the Pirates Player into any website or React application with
                  postMessage control.
                </p>
              </div>

              {/* Iframe Embed Code */}
              <div className="rounded-2xl border border-border/80 bg-surface/90 p-5 shadow-sm">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-sm font-semibold text-foreground">HTML Iframe Embed</span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => copyToClipboard(embedSnippet, setCopiedEmbed)}
                    className="shine h-8 gap-1.5 rounded-lg border-border text-xs font-semibold text-foreground hover:border-primary"
                  >
                    {copiedEmbed ? (
                      <Check className="h-3.5 w-3.5 text-success" weight="bold" />
                    ) : (
                      <Code className="h-3.5 w-3.5 text-peach" weight="bold" />
                    )}
                    <span>{copiedEmbed ? "Copied!" : "Copy Snippet"}</span>
                  </Button>
                </div>
                <pre className="overflow-x-auto rounded-xl border border-border/50 bg-black/60 p-4 font-mono text-xs text-peach">
                  <code>{embedSnippet}</code>
                </pre>
              </div>

              {/* React Component Code */}
              <div className="rounded-2xl border border-border/80 bg-surface/90 p-5 shadow-sm">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-sm font-semibold text-foreground">
                    React Component Usage
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => copyToClipboard(reactSnippet, setCopiedReact)}
                    className="shine h-8 gap-1.5 rounded-lg border-border text-xs font-semibold text-foreground hover:border-primary"
                  >
                    {copiedReact ? (
                      <Check className="h-3.5 w-3.5 text-success" weight="bold" />
                    ) : (
                      <Code className="h-3.5 w-3.5 text-peach" weight="bold" />
                    )}
                    <span>{copiedReact ? "Copied!" : "Copy Code"}</span>
                  </Button>
                </div>
                <pre className="overflow-x-auto rounded-xl border border-border/50 bg-black/60 p-4 font-mono text-xs text-peach">
                  <code>{reactSnippet}</code>
                </pre>
              </div>

              {/* Props Table */}
              <div className="rounded-2xl border border-border/80 bg-surface/90 p-5 shadow-sm">
                <h3 className="mb-3 text-sm font-semibold text-foreground">
                  PiratesPlayer Component Props
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-border text-muted-foreground">
                        <th className="pb-2 font-semibold">Prop</th>
                        <th className="pb-2 font-semibold">Type</th>
                        <th className="pb-2 font-semibold">Default</th>
                        <th className="pb-2 font-semibold">Description</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/50 font-mono text-muted-foreground">
                      <tr>
                        <td className="py-2.5 font-bold text-primary">src</td>
                        <td className="py-2.5">string</td>
                        <td className="py-2.5">required</td>
                        <td className="py-2.5 font-sans">Video URL (.m3u8 HLS or .mp4 / .webm)</td>
                      </tr>
                      <tr>
                        <td className="py-2.5 font-bold text-primary">title</td>
                        <td className="py-2.5">string</td>
                        <td className="py-2.5">required</td>
                        <td className="py-2.5 font-sans">Title displayed in overlay header</td>
                      </tr>
                      <tr>
                        <td className="py-2.5 font-bold text-primary">poster</td>
                        <td className="py-2.5">string</td>
                        <td className="py-2.5">undefined</td>
                        <td className="py-2.5 font-sans">
                          Initial cover image before playback starts
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2.5 font-bold text-primary">autoplay</td>
                        <td className="py-2.5">boolean</td>
                        <td className="py-2.5">false</td>
                        <td className="py-2.5 font-sans">
                          Auto play on load (falls back to muted if blocked)
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2.5 font-bold text-primary">loop</td>
                        <td className="py-2.5">boolean</td>
                        <td className="py-2.5">false</td>
                        <td className="py-2.5 font-sans">
                          Automatically replay video when finished
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2.5 font-bold text-primary">startAt</td>
                        <td className="py-2.5">number</td>
                        <td className="py-2.5">undefined</td>
                        <td className="py-2.5 font-sans">Starting position in seconds</td>
                      </tr>
                      <tr>
                        <td className="py-2.5 font-bold text-primary">theater</td>
                        <td className="py-2.5">boolean</td>
                        <td className="py-2.5">false</td>
                        <td className="py-2.5 font-sans">Wide theater mode viewport mode</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* postMessage API */}
              <div className="rounded-2xl border border-border/80 bg-surface/90 p-5 shadow-sm">
                <h3 className="mb-2 text-sm font-semibold text-foreground">
                  Iframe postMessage Commands
                </h3>
                <p className="text-xs text-muted-foreground mb-3">
                  Send commands to the embedded iframe with channel <code>"pots-player"</code>:
                </p>
                <div className="grid gap-2 text-xs sm:grid-cols-2">
                  <div className="rounded-xl border border-border/50 bg-black/40 p-3 font-mono">
                    <span className="text-primary font-bold">play</span>
                    <p className="font-sans text-muted-foreground mt-1">Start video playback</p>
                    <code className="text-[11px] text-peach">
                      {"{ channel: 'pots-player', type: 'play' }"}
                    </code>
                  </div>
                  <div className="rounded-xl border border-border/50 bg-black/40 p-3 font-mono">
                    <span className="text-primary font-bold">pause</span>
                    <p className="font-sans text-muted-foreground mt-1">Pause video playback</p>
                    <code className="text-[11px] text-peach">
                      {"{ channel: 'pots-player', type: 'pause' }"}
                    </code>
                  </div>
                  <div className="rounded-xl border border-border/50 bg-black/40 p-3 font-mono">
                    <span className="text-primary font-bold">seek</span>
                    <p className="font-sans text-muted-foreground mt-1">
                      Seek to seconds timestamp
                    </p>
                    <code className="text-[11px] text-peach">
                      {"{ channel: 'pots-player', type: 'seek', value: 45 }"}
                    </code>
                  </div>
                  <div className="rounded-xl border border-border/50 bg-black/40 p-3 font-mono">
                    <span className="text-primary font-bold">setSpeed</span>
                    <p className="font-sans text-muted-foreground mt-1">
                      Set playback rate (0.25 - 2)
                    </p>
                    <code className="text-[11px] text-peach">
                      {"{ channel: 'pots-player', type: 'setSpeed', value: 1.5 }"}
                    </code>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: SHORTCUTS & GESTURES */}
          {activeTab === "shortcuts" && (
            <div className="mt-6 space-y-6">
              <div>
                <span className="font-eyebrow text-xs font-semibold uppercase tracking-wider text-primary">
                  Controls Guide
                </span>
                <h2 className="text-xl font-bold tracking-tight text-foreground">
                  Keyboard & Touch Navigation
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Master desktop hotkeys and mobile gestures for seamless playback.
                </p>
              </div>

              <div className="grid gap-6 md:grid-cols-2">
                {/* Keyboard Shortcuts Card */}
                <div className="rounded-2xl border border-border/80 bg-surface/90 p-5 shadow-sm">
                  <div className="mb-4 flex items-center gap-2 border-b border-border/60 pb-3 font-bold text-foreground">
                    <Keyboard className="h-5 w-5 text-primary" weight="bold" />
                    <span>Keyboard Hotkeys</span>
                  </div>
                  <div className="space-y-2 text-xs">
                    {[
                      ["Space / K", "Toggle Play / Pause"],
                      ["J / L", "Seek ±10 seconds"],
                      ["← / →", "Seek ±5 seconds"],
                      ["↑ / ↓", "Volume ±5%"],
                      ["M", "Mute / Unmute"],
                      ["F", "Toggle Fullscreen"],
                      ["T", "Toggle Theater Mode"],
                      ["I", "Picture-in-Picture"],
                      ["0–9", "Jump to 0% – 90% timeline"],
                      ["< / >", "Decrease / Increase speed"],
                      ["Home / End", "Jump to beginning / end"],
                      ["N / P", "Next / Previous video"],
                      ["?", "Show shortcuts menu"],
                    ].map(([key, desc]) => (
                      <div
                        key={key}
                        className="flex items-center justify-between py-1 border-b border-border/30"
                      >
                        <kbd className="rounded-lg border border-border/80 bg-surface-elevated px-2 py-0.5 font-mono text-[11px] font-semibold text-peach shadow-sm">
                          {key}
                        </kbd>
                        <span className="text-muted-foreground">{desc}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Mobile Gestures Card */}
                <div className="rounded-2xl border border-border/80 bg-surface/90 p-5 shadow-sm">
                  <div className="mb-4 flex items-center gap-2 border-b border-border/60 pb-3 font-bold text-foreground">
                    <HandTap className="h-5 w-5 text-primary" weight="bold" />
                    <span>Mobile Touch Gestures</span>
                  </div>
                  <div className="space-y-3.5 text-xs text-muted-foreground">
                    <div className="flex items-start gap-3 rounded-xl border border-border/40 bg-surface-elevated/40 p-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/20 text-xs font-bold text-primary">
                        1x
                      </span>
                      <div>
                        <strong className="block text-foreground font-semibold">Single Tap</strong>
                        <span>Show or hide controls overlay.</span>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 rounded-xl border border-border/40 bg-surface-elevated/40 p-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/20 text-xs font-bold text-primary">
                        2x
                      </span>
                      <div>
                        <strong className="block text-foreground font-semibold">
                          Double Tap Left / Right
                        </strong>
                        <span>Seek backward or forward 10 seconds with streak accumulation.</span>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 rounded-xl border border-border/40 bg-surface-elevated/40 p-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/20 text-xs font-bold text-primary">
                        2x⚡
                      </span>
                      <div>
                        <strong className="block text-foreground font-semibold">
                          Long Press Hold
                        </strong>
                        <span>
                          Hold finger anywhere to boost speed to 2x; release to resume normal speed.
                        </span>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 rounded-xl border border-border/40 bg-surface-elevated/40 p-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/20 text-xs font-bold text-primary">
                        ↕
                      </span>
                      <div>
                        <strong className="block text-foreground font-semibold">
                          Vertical Swipe
                        </strong>
                        <span>Left side adjusts screen brightness; right side adjusts volume.</span>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 rounded-xl border border-border/40 bg-surface-elevated/40 p-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/20 text-xs font-bold text-primary">
                        🔒
                      </span>
                      <div>
                        <strong className="block text-foreground font-semibold">
                          Lock Controls
                        </strong>
                        <span>
                          Lock prevents accidental touches; tap the unlock pill to resume.
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>
      </main>

      {/* Minimal Footer */}
      <footer className="mt-12 border-t border-border/80 bg-surface/60 py-8 text-center text-xs text-muted-foreground backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1400px] flex-col items-center justify-center gap-3 px-6">
          <div className="flex items-center gap-3">
            <div className="h-px w-12 bg-border" />
            <Compass className="h-5 w-5 text-primary" weight="duotone" />
            <div className="h-px w-12 bg-border" />
          </div>
          <span className="font-brand text-2xl tracking-wide text-foreground">
            Stay curious, sailor.
          </span>
          <p className="text-muted-foreground/80">
            © {new Date().getFullYear()} Pirates of the Study. Crafted for high seas cinema &
            lag-free streaming.
          </p>
        </div>
      </footer>
    </div>
  );
}
