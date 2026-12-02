export interface SourceOption {
  label?: string;
  src: string;
  type?: string;
  height?: number;
}

export interface VideoItem {
  id: string;
  title: string;
  channel?: string;
  views?: string;
  uploaded?: string;
  duration?: string;
  thumbnail?: string;
  src: string;
  fallbackSrc?: string;
  backupSrc?: string;
  backupLabel?: string;
  description?: string;
  sources?: SourceOption[];
}

export const DEFAULT_MP4_FALLBACK =
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4";

export function isHls(url: string): boolean {
  if (typeof url !== "string") return false;
  return /\.m3u8($|\?)/i.test(url) || url.includes("/x36xhzz.m3u8");
}
