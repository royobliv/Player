export type EmbedCommand =
  | { type: "play" | "pause" }
  | { type: "seek"; value: number }
  | { type: "setSpeed"; value: number }
  | { type: "setQuality"; value: number };

export function parseCommand(data: unknown): EmbedCommand | null {
  if (!data || typeof data !== "object") return null;
  const d = data as Record<string, unknown>;
  if (d["channel"] !== "pots-player") return null;
  if (d["type"] === "play" || d["type"] === "pause") return { type: d["type"] };
  if (typeof d["value"] !== "number" || !Number.isFinite(d["value"])) return null;
  if (d["type"] === "seek" && d["value"] >= 0) return { type: d["type"], value: d["value"] };
  if (d["type"] === "setSpeed" && d["value"] >= 0.25 && d["value"] <= 3)
    return { type: d["type"], value: d["value"] };
  if (d["type"] === "setQuality" && Number.isInteger(d["value"]) && d["value"] >= -1)
    return { type: d["type"], value: d["value"] };
  return null;
}

export function safeMediaUrl(value: unknown): string | undefined {
  if (typeof value !== "string" || !value) return undefined;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : undefined;
  } catch {
    return undefined;
  }
}

export function parseWatchSearch(s: Record<string, unknown>) {
  return {
    v: typeof s["v"] === "string" ? s["v"] : "mux-hls",
    t:
      s["t"] !== undefined &&
      s["t"] !== null &&
      Number.isFinite(Number(s["t"])) &&
      Number(s["t"]) >= 0
        ? Number(s["t"])
        : undefined,
  };
}

export function parseEmbedSearch(s: Record<string, unknown>) {
  const theme: "dark" | "light" | "system" =
    s["theme"] === "light" ? "light" : s["theme"] === "dark" ? "dark" : "system";
  return {
    src: safeMediaUrl(s["src"]),
    title: typeof s["title"] === "string" ? s["title"] : "Pirates of the Study Player",
    poster: safeMediaUrl(s["poster"]),
    t: parseWatchSearch(s).t,
    autoplay:
      s["autoplay"] === true ||
      s["autoplay"] === "true" ||
      s["autoplay"] === 1 ||
      s["autoplay"] === "1",
    loop: s["loop"] === true || s["loop"] === "true" || s["loop"] === 1 || s["loop"] === "1",
    theme,
  };
}
