import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { initAudio, playMenuCry, stopMenuCry } from "./audio-player";
import { decodeSound } from "./sound-bank";

vi.hoisted(() => {
  vi.resetModules();
});

vi.mock("./sound-bank", () => ({ decodeSound: vi.fn() }));

const FULL_VOLUMES = { master: 1, effects: 1, interface: 1, battleMusic: 1, menuMusic: 1 };

describe("menu cry", () => {
  const start = vi.fn();
  const stop = vi.fn();

  const node = () => ({
    gain: { value: 1, setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn() },
    playbackRate: { value: 1 },
    connect: (output: unknown) => output,
    start,
    stop,
  });

  class FakeAudioContext {
    state = "running";
    currentTime = 0;
    destination = {};
    createGain = node;
    createBufferSource = node;
    addEventListener = vi.fn();
  }

  beforeEach(() => {
    vi.stubGlobal("AudioContext", FakeAudioContext);
    vi.stubGlobal("document", { addEventListener: vi.fn() });
    vi.stubGlobal("window", { addEventListener: vi.fn() });
    start.mockClear();
    stop.mockClear();
    initAudio(FULL_VOLUMES);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("never comes out when its file arrives after the editor has closed", async () => {
    let arrive: (sound: AudioBuffer) => void = () => undefined;
    const arriving = new Promise<AudioBuffer>((resolve) => {
      arrive = resolve;
    });
    vi.mocked(decodeSound).mockReturnValue(arriving);
    playMenuCry("pikachu");

    stopMenuCry();
    arrive({ duration: 1 } as AudioBuffer);
    await arriving;
    await Promise.resolve();

    expect(start).not.toHaveBeenCalled();
  });

  it("is cut when the editor closes while it plays", async () => {
    vi.mocked(decodeSound).mockResolvedValue({ duration: 1 } as AudioBuffer);
    playMenuCry("pikachu");
    await vi.waitFor(() => expect(start).toHaveBeenCalledTimes(1));

    stopMenuCry();

    expect(stop).toHaveBeenCalledTimes(1);
  });
});

describe("audio device refused by the system", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("raises no error, and the next gesture tries again", async () => {
    vi.resetModules();
    const fresh = await import("./audio-player");
    let attempts = 0;
    // What iOS answers while another app, or the system, holds the audio device. Not a `vi.fn()`: a
    // spy settles the promises it returns, and would hide the unhandled rejection.
    const refuse = (): Promise<void> => {
      attempts += 1;
      return Promise.reject(
        new DOMException("Failed to start the audio device", "InvalidStateError"),
      );
    };
    const node = () => ({ gain: { value: 1 }, connect: (output: unknown) => output });
    vi.stubGlobal(
      "AudioContext",
      class {
        state = "suspended";
        destination = {};
        createGain = node;
        addEventListener = vi.fn();
        resume = refuse;
        suspend = refuse;
      },
    );
    const gestures = new EventTarget();
    const page = Object.assign(new EventTarget(), { hidden: false });
    vi.stubGlobal("window", gestures);
    vi.stubGlobal("document", page);
    const unhandled = vi.fn();
    process.on("unhandledRejection", unhandled);

    fresh.initAudio(FULL_VOLUMES);
    gestures.dispatchEvent(new Event("pointerup"));
    gestures.dispatchEvent(new Event("pointerup"));
    page.dispatchEvent(new Event("visibilitychange"));
    await new Promise((resolve) => setTimeout(resolve));
    process.off("unhandledRejection", unhandled);

    expect(attempts).toBe(3);
    expect(unhandled).not.toHaveBeenCalled();
  });
});
