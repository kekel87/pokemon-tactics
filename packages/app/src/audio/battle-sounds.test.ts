import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const BASE_SIZE = 100_000;
const CRIES_SIZE = 60_000;
/** Sounds far enough from each other to come in one request each, but for the two of Thunderbolt. */
const MANIFEST = {
  files: { base: "aaaa1111", "dex-0001": "bbbb2222" },
  sounds: {
    "hit:normal": [0, 10, 300, "base"],
    "move:bolt": [30_000, 20, 300, "base"],
    "move:spark": [30_500, 30, 300, "base"],
    "move:splash": [60_000, 40, 300, "base"],
    "effect:heal": [BASE_SIZE - 50, 50, 300, "base"],
    "cry:charizard": [0, 15, 700, "dex-0001"],
    "cry:charizard-mega-x": [20_000, 25, 700, "dex-0001"],
    "cry:squirtle": [CRIES_SIZE - 35, 35, 700, "dex-0001"],
  },
  moves: {
    thunderbolt: [
      [0, "move:bolt", 1, 1],
      [100, "move:spark", 1, 1],
    ],
    surf: [[0, "move:splash", 1, 1]],
  },
  effects: { heal: [[0, "effect:heal", 1, 1]] },
};

describe("the sounds of one battle", () => {
  let bank: typeof import("./sound-bank");
  let asked: string[];
  let servesParts: boolean;

  const context = {
    decodeAudioData: async (encoded: ArrayBuffer) => ({ byteLength: encoded.byteLength }),
  } as unknown as BaseAudioContext;

  beforeEach(async () => {
    asked = [];
    servesParts = true;
    vi.stubGlobal("__APP_VERSION__", "v1");
    vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
      const file = /sounds-(.+)\.bin/.exec(url)?.[1];
      if (file === undefined) {
        return { ok: true, status: 200, json: async () => MANIFEST };
      }
      const size = file === "base" ? BASE_SIZE : CRIES_SIZE;
      const range = new Headers(init?.headers).get("range");
      asked.push(`${file} ${range ?? "whole"}`);
      if (range === null || !servesParts) {
        return { ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(size) };
      }
      const [start = 0, last = 0] = range.replace("bytes=", "").split("-").map(Number);
      return {
        ok: true,
        status: 206,
        headers: { get: () => `bytes ${start}-${last}/${size}` },
        arrayBuffer: async () => new ArrayBuffer(last - start + 1),
      };
    });
    vi.resetModules();
    bank = await import("./sound-bank");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("are its Pokemon's cries, Megas included, its moves, the hits and the effects", async () => {
    await bank.battleSoundsReady(["cry:charizard"], ["thunderbolt"]);

    expect([...asked].sort()).toEqual([
      "base bytes=0-9",
      "base bytes=30000-30529",
      `base bytes=${BASE_SIZE - 50}-${BASE_SIZE - 1}`,
      "dex-0001 bytes=0-14",
      "dex-0001 bytes=20000-20024",
    ]);
    expect(bank.isSoundLoaded("move:spark")).toBe(true);
    expect(bank.isSoundLoaded("cry:charizard-mega-x")).toBe(true);
    expect(bank.isSoundLoaded("move:splash")).toBe(false);
  });

  it("play from their own bytes, at their own length", async () => {
    await bank.battleSoundsReady([], ["thunderbolt"]);

    expect(await bank.decodeSound(context, "move:spark")).toEqual({ byteLength: 30 });
    expect(await bank.soundDurationMs("move:spark")).toBe(300);
    expect(asked.filter((request) => request.endsWith("whole"))).toEqual([]);
  });

  it("are not asked for again by the next battle", async () => {
    await bank.battleSoundsReady(["cry:charizard"], ["thunderbolt"]);
    asked = [];

    await bank.battleSoundsReady(["cry:charizard"], ["thunderbolt", "surf"]);

    expect(asked).toEqual(["base bytes=60000-60039"]);
  });

  it("leave alone the whole file of a cry already in", async () => {
    await bank.battleSoundsReady(["cry:charizard"], []);
    asked = [];

    await bank.soundBundleReady(["cry:charizard"]);

    expect(asked).toEqual(["base whole"]);
  });

  it("come with their whole files from a host that cannot serve parts", async () => {
    servesParts = false;

    await bank.battleSoundsReady(["cry:charizard"], ["thunderbolt"]);

    expect(asked.filter((request) => request.endsWith("whole")).sort()).toEqual([
      "base whole",
      "dex-0001 whole",
    ]);
    expect(bank.isSoundLoaded("move:splash")).toBe(true);
  });
});
