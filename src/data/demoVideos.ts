import type { VideoItem } from "@/lib/sources";
import bunny from "@/assets/bunny.png.asset.json";
import sintel from "@/assets/sintel.png.asset.json";
import mux from "@/assets/mux.jpg.asset.json";
import bunnyTrailer from "@/assets/bunny-trailer.mp4.asset.json";
import sintelTrailer from "@/assets/sintel-trailer.mp4.asset.json";
import backup from "@/assets/bunny-backup.webm.asset.json";

const B = "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/";
const CH = "Pirates of the Study";

export const demoVideos: VideoItem[] = [
  {
    id: "mux-hls",
    title: "Mux HLS Demo — A world in motion",
    channel: CH,
    views: "1.2M views",
    uploaded: "2 days ago",
    duration: "10:34",
    thumbnail: mux.url,
    src: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
    backupSrc: backup.url,
    backupLabel: "Compatibility backup · Big Buck Bunny trailer (30s)",
    description:
      "A journey through sweeping landscapes and extraordinary moments. A multi-quality demonstration stream from Mux, presented by Pirates of the Study.",
  },
  {
    id: "bbb",
    title: "Big Buck Bunny",
    channel: CH,
    views: "845K views",
    uploaded: "1 week ago",
    duration: "9:56",
    thumbnail: bunny.url,
    src: `${B}BigBuckBunny.mp4`,
    fallbackSrc: bunnyTrailer.url,
    backupSrc: backup.url,
    backupLabel: "Backup · Big Buck Bunny trailer",
    description:
      "A giant rabbit with a heart bigger than himself. Open movie by the Blender Foundation.",
  },
  {
    id: "ed",
    title: "Elephants Dream",
    channel: CH,
    views: "412K views",
    uploaded: "3 weeks ago",
    duration: "10:53",
    src: `${B}ElephantsDream.mp4`,
    description: "The first open movie, made entirely with open source tools.",
  },
  {
    id: "sintel",
    title: "Sintel",
    channel: CH,
    views: "2.3M views",
    uploaded: "1 month ago",
    duration: "14:48",
    thumbnail: sintel.url,
    src: `${B}Sintel.mp4`,
    fallbackSrc: sintelTrailer.url,
    backupLabel: "Backup · Sintel trailer",
    description: "A lonely young woman searches for her baby dragon.",
  },
  {
    id: "tos",
    title: "Tears of Steel",
    channel: CH,
    views: "998K views",
    uploaded: "2 months ago",
    duration: "12:14",
    src: `${B}TearsOfSteel.mp4`,
    description: "Sci-fi short about a group of warriors and scientists in Amsterdam.",
  },
  {
    id: "blazes",
    title: "For Bigger Blazes",
    channel: CH,
    views: "120K views",
    uploaded: "3 months ago",
    duration: "0:15",
    src: `${B}ForBiggerBlazes.mp4`,
    description: "A short, punchy clip — great for testing autoplay next.",
  },
];
