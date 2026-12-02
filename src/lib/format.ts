export const SEEK_STEP = 20;

export function clamp(val: number, min = 0, max = 1): number {
  return Math.min(Math.max(val, min), max);
}

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const s = Math.floor(seconds);
  const m = Math.floor(s / 60);
  const h = Math.floor(m / 60);
  const remM = m % 60;
  const remS = s % 60;
  const pad = (n: number) => n.toString().padStart(2, "0");

  if (h > 0) {
    return `${h}:${pad(remM)}:${pad(remS)}`;
  }
  return `${remM}:${pad(remS)}`;
}

export function formatSigned(val: number): string {
  const sign = val > 0 ? "+" : "";
  return `${sign}${Math.round(val)}s`;
}
