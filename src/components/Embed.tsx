import { useEffect, useRef } from "react";
import { PiratesPlayer, type PiratesPlayerHandle } from "@/components/player/PiratesPlayer";
import { demoVideos } from "@/data/demoVideos";
import { useTheme } from "@/hooks/useTheme";
import { parseCommand, type parseEmbedSearch } from "@/lib/embed";

export function Embed({ options }: { options: ReturnType<typeof parseEmbedSearch> }) {
  const player = useRef<PiratesPlayerHandle>(null);
  const origin = useRef<string | null>(null);
  const lastTime = useRef(0);
  useTheme(options.theme);
  useEffect(() => {
    try {
      origin.current = document.referrer ? new URL(document.referrer).origin : null;
    } catch {
      origin.current = null;
    }
    const receive = (event: MessageEvent) => {
      if (event.source !== window.parent || !origin.current || event.origin !== origin.current)
        return;
      const command = parseCommand(event.data);
      const p = player.current;
      if (!command || !p) return;
      if (command.type === "play") p.play();
      else if (command.type === "pause") p.pause();
      else if (command.type === "seek") p.seek(command.value);
      else if (command.type === "setSpeed") p.setSpeed(command.value);
      else if (command.type === "setQuality") p.setQuality(command.value);
    };
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, []);
  const send = (type: string, data: Record<string, unknown> = {}) => {
    if (origin.current && window.parent !== window)
      window.parent.postMessage({ channel: "pots-player", type, ...data }, origin.current);
  };
  return (
    <div className="h-dvh w-full overflow-hidden bg-player-bg">
      <PiratesPlayer
        ref={player}
        src={options.src ?? demoVideos[0]?.src ?? ""}
        backupSrc={options.src ? undefined : demoVideos[0]?.backupSrc}
        backupLabel={options.src ? undefined : demoVideos[0]?.backupLabel}
        title={options.title}
        poster={options.poster ?? (options.src ? undefined : demoVideos[0]?.thumbnail)}
        autoplay={options.autoplay}
        loop={options.loop}
        startAt={options.t}
        theme={options.theme}
        className="h-full aspect-auto"
        onReady={() => send("ready")}
        onPlay={() => send("play")}
        onPause={() => send("pause")}
        onEnded={() => send("ended")}
        onError={(message) => send("error", { message })}
        onTimeUpdate={(currentTime, duration) => {
          if (Date.now() - lastTime.current < 250) return;
          lastTime.current = Date.now();
          send("timeupdate", {
            currentTime,
            duration: Number.isFinite(duration) ? duration : null,
          });
        }}
      />
    </div>
  );
}
