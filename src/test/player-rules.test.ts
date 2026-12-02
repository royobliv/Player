import { describe, expect, it } from "vitest";
import { parseCommand, parseEmbedSearch, parseWatchSearch } from "@/lib/embed";
import { SPEEDS } from "@/components/player/SettingsMenu";
import { demoVideos } from "@/data/demoVideos";
describe("Requested player rules", () => {
  it("provides six videos and the requested HLS demo", () => {
    expect(demoVideos).toHaveLength(6);
    expect(demoVideos[0]?.src).toBe("https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8");
  });
  it("offers every requested speed", () => {
    expect(SPEEDS).toEqual([0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2]);
  });
  it("accepts timestamps including zero", () => {
    expect(parseWatchSearch({ t: "123" }).t).toBe(123);
    expect(parseWatchSearch({ t: "0" }).t).toBe(0);
  });
  it("defaults embed to system theme and manual playback", () => {
    expect(parseEmbedSearch({})).toMatchObject({ theme: "system", autoplay: false, loop: false });
    expect(parseEmbedSearch({ autoplay: "1", loop: "true" })).toMatchObject({
      autoplay: true,
      loop: true,
    });
  });
  it("validates embed commands", () => {
    expect(parseCommand({ channel: "pots-player", type: "seek", value: 123 })).toEqual({
      type: "seek",
      value: 123,
    });
    expect(parseCommand({ channel: "pots-player", type: "setSpeed", value: 2 })).toEqual({
      type: "setSpeed",
      value: 2,
    });
    expect(parseCommand({ channel: "pots-player", type: "setQuality", value: -1 })).toEqual({
      type: "setQuality",
      value: -1,
    });
    expect(parseCommand({ channel: "other", type: "play" })).toBeNull();
    expect(parseCommand({ channel: "pots-player", type: "seek", value: -1 })).toBeNull();
    expect(parseCommand({ channel: "pots-player", type: "setSpeed", value: Infinity })).toBeNull();
  });
});
