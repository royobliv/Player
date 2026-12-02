# Pirates of the Study Player

Frontend-only React + TypeScript + Tailwind v4 player. The demo host uses TanStack Start/Vite; the player has no router dependency. No backend, subtitles or captions.

### Design v2: Pirate Orange Theme

Full redesign featuring the warm pirate orange aesthetic (`oklch(0.70 0.19 45)` burnt orange & peach highlights), modern `@phosphor-icons/react` iconography, a floating glass header, a centered cinema stage, smooth snap carousel on desktop, and clean vertical list on mobile. Zero green/teal traces. Pure performance with lag-free seeking and hls.js optimization.

## React integration

Copy `src/components/player`, `useHls.ts`, `useFullscreen.ts`, `src/lib/format.ts`, and `src/lib/sources.ts`. Install `hls.js` and `lucide-react`, configure the `@/` alias, and include the player tokens/utilities from `src/styles.css`. A host must supply the Tailwind v4 stylesheet; copying only the TSX is not sufficient.

```tsx
import { PiratesPlayer } from "@/components/player/PiratesPlayer";

<PiratesPlayer
  src="https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8"
  title="My film"
  channel="Pirates of the Study"
  poster="https://your-site.example/poster.jpg"
  startAt={30}
  onReady={() => console.log("Ready")}
/>;
```

Props include `src`, `sources?: {label,src}[]`, `title`, `poster`, `channel`, `autoplay`, `startAt`, `loop`, `playlist`, `onNext`, `onPrev`, `onSelect`, `onEnded`, `onTimeUpdate`, `onReady`, `onPlay`, `onPause`, `onError`, `theme`, `className`, `fallbackSrc`, `theater`, `onTheaterToggle`, `onSpeedChange`, `onLoopChange`, and `keyboard`. Use a ref for `play()`, `pause()`, `seek(seconds)`, `setSpeed(rate)`, `setQuality(index)` and `video`.

## Iframe integration

Publish the app and replace `https://your-player.example` below with its actual address. Encode the src/title/poster query values with URLSearchParams.

```html
<iframe
  id="pots"
  src="https://your-player.example/embed?src=https%3A%2F%2Ftest-streams.mux.dev%2Fx36xhzz%2Fx36xhzz.m3u8&title=My%20film&t=30&theme=dark&autoplay=0&loop=0"
  title="Pirates of the Study video player"
  style="width:100%;aspect-ratio:16/9;border:0"
  allow="autoplay; fullscreen; picture-in-picture; screen-wake-lock"
  allowfullscreen
></iframe>
```

`/embed` accepts `src`, `title`, `poster`, `t`, `autoplay`, `theme` (dark/light/system) and `loop`. It contains only the player and fills its viewport.

### postMessage API

```js
const iframe = document.getElementById("pots");
const playerOrigin = "https://your-player.example";
iframe.contentWindow.postMessage({ channel: "pots-player", type: "play" }, playerOrigin);
iframe.contentWindow.postMessage(
  { channel: "pots-player", type: "seek", value: 123 },
  playerOrigin,
);
iframe.contentWindow.postMessage(
  { channel: "pots-player", type: "setSpeed", value: 1.5 },
  playerOrigin,
);
iframe.contentWindow.postMessage(
  { channel: "pots-player", type: "setQuality", value: -1 },
  playerOrigin,
);
// Other command: pause. Quality = HLS level index or manual MP4 index; -1 = HLS Auto.
window.addEventListener("message", (event) => {
  if (event.origin !== playerOrigin || event.source !== iframe.contentWindow) return;
  if (event.data?.channel === "pots-player") console.log(event.data);
});
```

Events: `ready`, `play`, `pause`, `ended`, `error` ({message}), `timeupdate` ({currentTime,duration}, at most 4/sec). Commands require the direct parent and referrer origin. Do not set `referrerpolicy="no-referrer"`; without a parent origin messaging is intentionally disabled. Use the default strict-origin-when-cross-origin policy.

## Behavior

Touch: tap toggles controls; double tap sides skips 10s; center toggles playback; hold 500ms enables temporary 2x. Horizontal drag seeks, vertical fullscreen edge drags change brightness/volume, portrait upward swipe requests fullscreen. Settings include speed, quality, loop, autoplay next (5s), stable controls, gestures and pause-on-hidden. Volume, speed, resume and page theme persist locally. Save/Like/Subscribe are UI-only toggles.

Keyboard: Space/K, J/L, arrows, M, F, T, I (PiP), N/P, digits, Home/End, Shift+,/Shift+. and ?. Media Session, wake lock, native fullscreen and PiP depend on browser support. Rotation-triggered fullscreen may be rejected without a user gesture. iOS native fullscreen uses platform controls and cannot display custom overlays. Autoplay may start muted if sound is blocked. Optional floating mini-player is not implemented; PiP is available on supporting browsers.

## Demo source availability

The supplied Google sample bucket currently returns HTTP 403 (checked October 24, 2026), including its thumbnails. Original URLs remain in the playlist. Big Buck Bunny and Sintel have explicitly labeled trailer backups, not full-movie replacements; other unavailable films show Retry. The Mux stream offers adaptive qualities in browsers with compatible codecs; the sandbox Chromium lacks those codecs, so playback was verified through the labeled 30-second WebM compatibility backup. Its requested Big Buck Bunny MP4 fallback is preserved but subject to the same upstream restriction. Available film posters and a real Mux frame are stored as CDN asset pointers; unavailable thumbnails use a film placeholder. Adaptive quality switching remains unverified in a codec-compatible browser.

## Development

`bun install`, `bun run dev`, `bun run test`. No additional runtime dependency was needed beyond the already-installed hls.js. Device-only orientation, haptics, wake lock and iOS PiP need testing on actual hardware.
