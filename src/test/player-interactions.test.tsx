// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PiratesPlayer } from "@/components/player/PiratesPlayer";

vi.mock("@/hooks/useHls", () => ({ useHls: () => ({ current: null }) }));
vi.mock("@/hooks/useFullscreen", () => ({
  useFullscreen: () => ({ isFullscreen: false, enter: vi.fn(), exit: vi.fn(), toggle: vi.fn() }),
}));

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(function (
    this: HTMLMediaElement,
  ) {
    Object.defineProperty(this, "paused", { configurable: true, value: false });
    this.dispatchEvent(new Event("play"));
    return Promise.resolve();
  });
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(function (
    this: HTMLMediaElement,
  ) {
    Object.defineProperty(this, "paused", { configurable: true, value: true });
    this.dispatchEvent(new Event("pause"));
  });
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

function mountPlayer() {
  const result = render(<PiratesPlayer src="clip.webm" title="Test film" />);
  fireEvent.click(screen.getByRole("button", { name: "Play video" }));
  const video = result.container.querySelector("video");
  if (!video) throw new Error("Missing video");
  Object.defineProperty(video, "duration", { configurable: true, value: 120 });
  video.currentTime = 50;
  return { ...result, video };
}

describe("Player control interactions", () => {
  it("center play/pause changes actual media playback", () => {
    const { video } = mountPlayer();
    fireEvent.click(screen.getAllByRole("button", { name: "Pause" })[0] as HTMLElement);
    expect(video.paused).toBe(true);
    fireEvent.click(screen.getAllByRole("button", { name: "Play" })[0] as HTMLElement);
    expect(video.paused).toBe(false);
  });
  it("center backward control seeks exactly 20 seconds", () => {
    const { video } = mountPlayer();
    fireEvent.click(screen.getAllByRole("button", { name: "Back 20 seconds" })[0] as HTMLElement);
    expect(video.currentTime).toBe(30);
  });
  it("center forward control seeks exactly 20 seconds", () => {
    const { video } = mountPlayer();
    fireEvent.click(
      screen.getAllByRole("button", { name: "Forward 20 seconds" })[0] as HTMLElement,
    );
    expect(video.currentTime).toBe(70);
  });
  it("outside pointer dismisses settings without starting playback", () => {
    const { video } = mountPlayer();
    fireEvent.click(screen.getAllByRole("button", { name: "Pause" })[0] as HTMLElement);
    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(video.paused).toBe(true);
  });
  it("single tap hides and reveals all controls while paused", () => {
    const { container, video } = mountPlayer();
    fireEvent.click(screen.getAllByRole("button", { name: "Pause" })[0] as HTMLElement);
    const layer = container.querySelector("[data-player-gestures]");
    if (!layer) throw new Error("Missing gesture surface");
    const tap = () => {
      fireEvent.pointerDown(layer, {
        pointerId: 1,
        pointerType: "touch",
        clientX: 10,
        clientY: 10,
      });
      fireEvent.pointerUp(layer, { pointerId: 1, pointerType: "touch", clientX: 10, clientY: 10 });
      act(() => vi.advanceTimersByTime(300));
    };
    tap();
    expect(container.querySelector('[data-controls-visible="false"]')).not.toBeNull();
    tap();
    expect(container.querySelector('[data-controls-visible="true"]')).not.toBeNull();
    expect(video.paused).toBe(true);
  });
  it("long press engages 2x speed and strictly suppresses controls overlay", () => {
    const { container, video } = mountPlayer();
    // Video is playing
    expect(video.paused).toBe(false);
    const layer = container.querySelector("[data-player-gestures]");
    if (!layer) throw new Error("Missing gesture surface");

    // Hold down for 550ms to trigger boost
    fireEvent.pointerDown(layer, {
      pointerId: 2,
      pointerType: "touch",
      clientX: 50,
      clientY: 50,
    });
    act(() => vi.advanceTimersByTime(550));

    // Video playback rate is now 2x
    expect(video.playbackRate).toBe(2);
    // 2X SPEED badge is rendered
    expect(screen.getByText("2X SPEED")).not.toBeNull();
    // Controls overlay is strictly hidden
    expect(container.querySelector('[data-controls-visible="false"]')).not.toBeNull();

    // Release hold
    fireEvent.pointerUp(layer, { pointerId: 2, pointerType: "touch", clientX: 50, clientY: 50 });
    expect(video.playbackRate).toBe(1);
    expect(screen.queryByText("2X SPEED")).toBeNull();
  });
  it("buffering loader appears in exact center zone behind play/pause when visible and alone when hidden", () => {
    const { container, video } = mountPlayer();
    // Initially not buffering
    expect(container.querySelector(".player-center-zone .player-buffer")).toBeNull();

    // Trigger buffering event on media
    act(() => {
      video.dispatchEvent(new Event("waiting"));
    });

    // The player-buffer loader is now rendered in player-center-zone
    const loader = container.querySelector(".player-center-zone .player-buffer");
    expect(loader).not.toBeNull();
    expect(loader?.getAttribute("data-player-buffering")).toBe("true");
    expect(loader?.getAttribute("role")).toBe("status");
    expect(loader?.getAttribute("aria-label")).toBe("Loading");

    // Controls are visible, so Play/Pause button in center zone is visible alongside loader
    const pauseBtn = screen.getAllByRole("button", { name: "Pause" })[0];
    expect(pauseBtn?.classList.contains("opacity-100")).toBe(true);

    // Hide controls via timeout (scheduleHide 3500ms)
    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(container.querySelector('[data-controls-visible="false"]')).not.toBeNull();

    // Loader is still in the exact same player-center-zone
    expect(container.querySelector(".player-center-zone .player-buffer")).toBe(loader);
    // While the buttons in player-center-zone are hidden
    expect(pauseBtn?.classList.contains("opacity-0")).toBe(true);
    // Back button in player-center-zone is hidden
    const backBtn = screen.getAllByRole("button", { name: "Back 20 seconds" })[0];
    expect(backBtn?.classList.contains("opacity-0")).toBe(true);

    // Playing event clears buffering
    act(() => {
      video.dispatchEvent(new Event("playing"));
    });
    expect(container.querySelector(".player-center-zone .player-buffer")).toBeNull();
  });
});
