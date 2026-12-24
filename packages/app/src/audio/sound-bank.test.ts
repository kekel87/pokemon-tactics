import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const MOVE_URL = "assets/audio/ui/move.mp3";
const MANIFEST_URL = "assets/audio/sounds-manifest.json?v=v2026.9.1";
const BASE_URL = "assets/audio/sounds-base.bin?v=aaaa1111";
const GEN_1_URL = "assets/audio/sounds-gen-1.bin?v=bbbb2222";
const GEN_4_URL = "assets/audio/sounds-gen-4.bin?v=cccc3333";
const BUNDLE_SOUND = "hit:normal";
const BUNDLE_BYTES = 64;
const HIT_OFFSET = 16;
const HIT_LENGTH = 24;
const CRY_LENGTH = 12;

const MANIFEST = {
  files: { base: "aaaa1111", "gen-1": "bbbb2222", "gen-4": "cccc3333" },
  sounds: {
    [BUNDLE_SOUND]: [HIT_OFFSET, HIT_LENGTH, 300, "base"],
    "cry:pikachu": [0, CRY_LENGTH, 700, "gen-1"],
    "cry:garchomp": [8, CRY_LENGTH, 900, "gen-4"],
  },
  moves: {},
  effects: {},
};

const FAILURES = ["missing", "offline", "undecodable"] as const;

describe("sound bank", () => {
  let bank: typeof import("./sound-bank");
  let fetched: string[];
  let failure: (typeof FAILURES)[number] | null;
  let missingUrls: string[];
  let decodedLengths: number[];

  const context = {
    decodeAudioData: async (encoded: ArrayBuffer): Promise<{ byteLength: number }> => {
      decodedLengths.push(encoded.byteLength);
      if (failure === "undecodable") {
        throw new Error("undecodable");
      }
      return { byteLength: encoded.byteLength };
    },
  } as unknown as BaseAudioContext;

  beforeEach(async () => {
    fetched = [];
    failure = null;
    missingUrls = [];
    decodedLengths = [];
    vi.stubGlobal("__APP_VERSION__", "v2026.9.1");
    vi.stubGlobal("fetch", async (url: string) => {
      fetched.push(url);
      if (failure === "offline") {
        throw new Error("offline");
      }
      const isMissing = failure === "missing" || missingUrls.includes(url);
      return {
        ok: !isMissing,
        status: isMissing ? 404 : 200,
        arrayBuffer: async () => new ArrayBuffer(url.includes(".bin") ? BUNDLE_BYTES : 8),
        json: async () => MANIFEST,
      };
    });
    vi.resetModules();
    bank = await import("./sound-bank");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe("interface sounds", () => {
    it.each(["move", "open", "error"])(
      "loads « ui:%s » from its own file under assets/audio/ui, without the battle bundle",
      async (name) => {
        const sound = await bank.decodeSound(context, `ui:${name}`);

        expect(sound).not.toBeNull();
        expect(fetched).toEqual([`assets/audio/ui/${name}.mp3`]);
      },
    );

    it("keeps a loaded sound: the next press fetches nothing", async () => {
      const first = await bank.decodeSound(context, "ui:move");

      const second = await bank.decodeSound(context, "ui:move");

      expect(second).toBe(first);
      expect(fetched).toEqual([MOVE_URL]);
    });

    it("shares one load between two presses that come before it ends", async () => {
      await Promise.all([
        bank.decodeSound(context, "ui:move"),
        bank.decodeSound(context, "ui:move"),
      ]);

      expect(fetched).toEqual([MOVE_URL]);
    });

    it.each(FAILURES)(
      "gives a silent sound for a file that is %s, and asks again at the next press",
      async (failing) => {
        failure = failing;
        expect(await bank.decodeSound(context, "ui:move")).toBeNull();
        failure = null;

        expect(await bank.decodeSound(context, "ui:move")).not.toBeNull();
        expect(fetched).toEqual([MOVE_URL, MOVE_URL]);
      },
    );
  });

  describe("bundle sounds", () => {
    it("decodes a battle sound from its byte range of the bundle, not from a file of its own", async () => {
      const sound = await bank.decodeSound(context, BUNDLE_SOUND);

      expect(sound).not.toBeNull();
      expect([...fetched].sort()).toEqual([BASE_URL, MANIFEST_URL].sort());
      expect(decodedLengths).toEqual([HIT_LENGTH]);
    });

    it("gives a silent sound for an id the bundle does not have", async () => {
      expect(await bank.decodeSound(context, "cry:missingno")).toBeNull();
      expect(decodedLengths).toEqual([]);
    });

    it("resolves the loading veil's wait when the bundle fails to load", async () => {
      failure = "missing";

      await expect(bank.soundBundleReady()).resolves.toBeUndefined();
      expect(await bank.decodeSound(context, BUNDLE_SOUND)).toBeNull();
    });

    it("fetches the base file and only the generations of the cries asked for, once each", async () => {
      await bank.soundBundleReady(["cry:pikachu", "cry:missingno"]);
      await bank.soundBundleReady(["cry:pikachu"]);

      expect([...fetched].sort()).toEqual([BASE_URL, GEN_1_URL, MANIFEST_URL].sort());
    });

    it("brings in the file of a cry nothing preloaded, without the base file", async () => {
      expect(await bank.decodeSound(context, "cry:garchomp")).not.toBeNull();

      expect(fetched).toEqual([MANIFEST_URL, GEN_4_URL]);
      expect(decodedLengths).toEqual([CRY_LENGTH]);
    });

    it("tells the sounds whose file is in from the others", async () => {
      expect(bank.isSoundLoaded("cry:pikachu")).toBe(false);

      await bank.soundBundleReady(["cry:pikachu"]);

      expect(bank.isSoundLoaded("cry:pikachu")).toBe(true);
      expect(bank.isSoundLoaded(BUNDLE_SOUND)).toBe(true);
      expect(bank.isSoundLoaded("cry:garchomp")).toBe(false);
      expect(bank.isSoundLoaded("cry:missingno")).toBe(false);
    });

    it("silences only the sounds of a file that fails to load", async () => {
      missingUrls = [GEN_1_URL];

      await expect(bank.soundBundleReady(["cry:pikachu"])).resolves.toBeUndefined();

      expect(await bank.decodeSound(context, "cry:pikachu")).toBeNull();
      expect(await bank.soundDurationMs("cry:pikachu")).toBe(0);
      expect(bank.isSoundLoaded("cry:pikachu")).toBe(false);
      expect(await bank.soundDurationMs(BUNDLE_SOUND)).toBe(300);
    });
  });
});
