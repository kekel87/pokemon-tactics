import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const MOVE_URL = "assets/audio/ui/move.mp3";
const MANIFEST_URL = "assets/audio/sounds-manifest.json?v=v2026.9.1";
const BASE_URL = "assets/audio/sounds-base.bin?v=aaaa1111";
const GEN_1_URL = "assets/audio/sounds-gen-1.bin?v=bbbb2222";
const GEN_4_URL = "assets/audio/sounds-gen-4.bin?v=cccc3333";
const BUNDLE_SOUND = "hit:normal";
const HIT_OFFSET = 16;
const HIT_LENGTH = 24;
const CRY_LENGTH = 12;
/** Each file ends with its last sound. */
const FILE_BYTES: Readonly<Record<string, number>> = { base: 40, "gen-1": 12, "gen-4": 20 };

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

const NEW_CRY_LENGTH = 30;
const NEW_GEN_1_URL = "assets/audio/sounds-gen-1.bin?v=dddd4444";
/** The next release: the cry of Pikachu has moved in a file of another size. */
const NEW_MANIFEST = {
  ...MANIFEST,
  files: { ...MANIFEST.files, "gen-1": "dddd4444" },
  sounds: { ...MANIFEST.sounds, "cry:pikachu": [5, NEW_CRY_LENGTH, 800, "gen-1"] },
};

const FAILURES = ["missing", "offline", "undecodable"] as const;

describe("sound bank", () => {
  let bank: typeof import("./sound-bank");
  let fetched: string[];
  let failure: (typeof FAILURES)[number] | null;
  let missingUrls: string[];
  let decodedLengths: number[];
  let fileBytes: Record<string, number>;
  let servedManifest: typeof MANIFEST;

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
    fileBytes = { ...FILE_BYTES };
    servedManifest = MANIFEST;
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
        arrayBuffer: async () =>
          new ArrayBuffer(fileBytes[/sounds-(.+)\.bin/.exec(url)?.[1] ?? ""] ?? 8),
        json: async () => servedManifest,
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

    it("asks for the cries before the base file, far heavier", async () => {
      await bank.soundBundleReady(["cry:pikachu", "cry:garchomp"]);

      expect(fetched).toEqual([MANIFEST_URL, GEN_1_URL, GEN_4_URL, BASE_URL]);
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

    it.each([
      ["the manifest", MANIFEST_URL],
      ["the base file", BASE_URL],
      ["a generation's file", GEN_1_URL],
    ])("brings back, at the next battle, the sounds that %s had failed", async (_name, url) => {
      const sounds = [BUNDLE_SOUND, "cry:pikachu"];
      missingUrls = [url];
      await bank.soundBundleReady(["cry:pikachu"]);
      await Promise.all(sounds.map((sound) => bank.decodeSound(context, sound)));
      missingUrls = [];

      bank.forgetFailedSounds();
      await bank.soundBundleReady(["cry:pikachu"]);

      expect(sounds.map(bank.isSoundLoaded)).toEqual([true, true]);
      expect(await bank.decodeSound(context, BUNDLE_SOUND)).not.toBeNull();
      expect(await bank.decodeSound(context, "cry:pikachu")).not.toBeNull();
    });

    it("sends no request for a failed file while the battle lasts", async () => {
      failure = "offline";
      await bank.soundBundleReady(["cry:pikachu"]);
      const requests = fetched.length;

      await bank.decodeSound(context, BUNDLE_SOUND);
      await bank.decodeSound(context, BUNDLE_SOUND);
      await bank.moveSoundEvents("tackle");
      await bank.soundBundleReady(["cry:pikachu"]);

      expect(fetched).toHaveLength(requests);
    });

    it("downloads nothing again when nothing failed", async () => {
      await bank.soundBundleReady(["cry:pikachu"]);
      const requests = fetched.length;

      bank.forgetFailedSounds();
      await bank.soundBundleReady(["cry:pikachu"]);

      expect(fetched).toHaveLength(requests);
    });

    it("reads the manifest again when a release has replaced a file under the open page", async () => {
      await bank.soundBundleReady();
      fileBytes["gen-1"] = 35;
      servedManifest = NEW_MANIFEST;

      await bank.decodeSound(context, "cry:pikachu");
      await bank.decodeSound(context, BUNDLE_SOUND);

      expect(fetched).toEqual([MANIFEST_URL, BASE_URL, GEN_1_URL, MANIFEST_URL, NEW_GEN_1_URL]);
      expect(decodedLengths).toEqual([NEW_CRY_LENGTH, HIT_LENGTH]);
      expect(await bank.soundDurationMs("cry:pikachu")).toBe(800);
    });

    it("stays silent, without looping, when the file never matches its manifest", async () => {
      fileBytes["gen-1"] = 99;

      expect(await bank.decodeSound(context, "cry:pikachu")).toBeNull();

      expect(fetched).toEqual([MANIFEST_URL, GEN_1_URL, MANIFEST_URL, GEN_1_URL]);
      expect(decodedLengths).toEqual([]);
    });
  });
});
