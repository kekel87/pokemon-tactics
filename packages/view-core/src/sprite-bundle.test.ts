import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getAtlasBlobUrl,
  getAtlasJson,
  getItemIconCell,
  getItemIconSheetUrl,
  getOffsets,
  getPortraitCell,
  getPortraitSheetUrl,
  getResolvedAtlas,
  hasSprite,
  loadSpriteBundle,
  loadSprites,
  resetSpriteBundleForTest,
  SpriteFilesOutdatedError,
} from "./sprite-bundle.js";

const WEBP_BYTES = new Uint8Array([0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4]);
const PIKACHU_JSON = { frames: {}, meta: { size: { w: 64, h: 64 } } };
const DUMMY_JSON = { frames: {}, meta: { size: { w: 32, h: 32 } } };

async function gzip(text: string): Promise<Uint8Array> {
  const stream = new Blob([text]).stream().pipeThrough(new CompressionStream("gzip"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function spriteFile(
  jsonById: Record<string, unknown>,
): Promise<{ bytes: Uint8Array; json: number[] }> {
  const block = await gzip(JSON.stringify(jsonById));
  const bytes = new Uint8Array(WEBP_BYTES.length + block.length);
  bytes.set(WEBP_BYTES, 0);
  bytes.set(block, WEBP_BYTES.length);
  return { bytes, json: [WEBP_BYTES.length, block.length] };
}

async function buildBundle() {
  const base = await spriteFile({ dummy: DUMMY_JSON });
  const generation = await spriteFile({
    pikachu: PIKACHU_JSON,
    charizard: DUMMY_JSON,
    "charizard-mega-y": DUMMY_JSON,
  });
  const manifest = {
    version: 4,
    portraitGrid: { cols: 32, cell: 40, hash: "aaaa1111" },
    itemIconGrid: { cols: 16, cell: 24, hash: "bbbb2222" },
    files: {
      base: { json: base.json, hash: "cccc3333" },
      "gen-1": { json: generation.json, hash: "dddd4444" },
    },
    atlas: {
      dummy: { file: "base", image: [0, WEBP_BYTES.length] },
      pikachu: { file: "gen-1", image: [0, WEBP_BYTES.length] },
    },
    offsets: { pikachu: { footOffsetY: 4, headOffsetY: -6, shadowSize: 2 } },
    portraits: { pikachu: 35 },
    itemIcons: { "life-orb": 18 },
  };
  return { files: { base: base.bytes, "gen-1": generation.bytes }, manifest };
}

function plainResponse(bytes: Uint8Array): Response {
  return {
    ok: true,
    headers: { get: () => null },
    body: null,
    arrayBuffer: async () => bytes.slice().buffer,
  } as unknown as Response;
}

async function stubNetwork(options: { failGenerationOnce?: boolean } = {}) {
  const { files, manifest } = await buildBundle();
  let generationFailures = options.failGenerationOnce ? 1 : 0;
  const fetchMock = vi.fn(async (url: string) => {
    if (url.endsWith("sprites-base.bin?v=cccc3333")) {
      return plainResponse(files.base);
    }
    if (url.endsWith("sprites-gen-1.bin?v=dddd4444")) {
      if (generationFailures > 0) {
        generationFailures -= 1;
        return { ok: false, status: 503, statusText: "Unavailable" } as unknown as Response;
      }
      return plainResponse(files["gen-1"]);
    }
    return { ok: true, json: async () => manifest } as unknown as Response;
  });
  vi.stubGlobal("fetch", fetchMock);
  const createObjectURL = vi.fn((_blob: Blob) => "blob:mock");
  vi.stubGlobal("URL", { createObjectURL, revokeObjectURL: vi.fn() });
  return { fetchMock, createObjectURL, files, manifest };
}

function generationFetches(fetchMock: ReturnType<typeof vi.fn>): number {
  return fetchMock.mock.calls.filter(([url]) =>
    String(url).endsWith("sprites-gen-1.bin?v=dddd4444"),
  ).length;
}

afterEach(() => {
  resetSpriteBundleForTest();
  vi.unstubAllGlobals();
});

describe("sprite-bundle boot", () => {
  it("loads the manifest and the base file only", async () => {
    const { fetchMock } = await stubNetwork();

    await loadSpriteBundle({ version: "v1-2 b", basePath: "assets/sprites" });

    expect(hasSprite("pikachu")).toBe(true);
    expect(hasSprite("missingno")).toBe(false);
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      "assets/sprites/sprites-manifest.json?v=v1-2%20b",
      "assets/sprites/sprites-base.bin?v=cccc3333",
    ]);
    expect(getAtlasJson("dummy")).toEqual(DUMMY_JSON);
  });

  it("downloads the base file alongside the manifest when the build knows its hash", async () => {
    const { fetchMock } = await stubNetwork();

    const loading = loadSpriteBundle({
      version: "v1",
      baseHash: "cccc3333",
      basePath: "assets/sprites",
    });

    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      "assets/sprites/sprites-base.bin?v=cccc3333",
      "assets/sprites/sprites-manifest.json?v=v1",
    ]);
    await loading;
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(getAtlasJson("dummy")).toEqual(DUMMY_JSON);
  });

  it("shows a Mega without a sprite as its species, until it has its own", async () => {
    const { manifest } = await stubNetwork();
    const species = { ...manifest.atlas.pikachu };
    Object.assign(manifest.atlas, { charizard: species });
    Object.assign(manifest.portraits, { charizard: 7 });
    await loadSpriteBundle({ version: "v1", basePath: "assets/sprites" });
    expect(hasSprite("charizard-mega-y")).toBe(true);
    await loadSprites(["charizard-mega-y"]);

    expect(getResolvedAtlas("charizard-mega-y").isStandIn).toBe(true);
    expect(getResolvedAtlas("charizard").isStandIn).toBe(false);
    expect(getPortraitCell("charizard-mega-y")).toEqual(getPortraitCell("charizard"));

    resetSpriteBundleForTest();
    Object.assign(manifest.atlas, { "charizard-mega-y": species });
    await loadSpriteBundle({ version: "v1", basePath: "assets/sprites" });
    await loadSprites(["charizard-mega-y"]);
    expect(getResolvedAtlas("charizard-mega-y").isStandIn).toBe(false);
  });

  it("refuses a sprite whose generation is not loaded yet", async () => {
    await stubNetwork();
    await loadSpriteBundle({ version: "v1-2 b", basePath: "assets/sprites" });

    expect(() => getAtlasJson("pikachu")).toThrow(/not loaded/);
  });

  it("returns the offsets, portrait and item-icon cells from the manifest", async () => {
    await stubNetwork();
    await loadSpriteBundle({ version: "v1-2 b", basePath: "assets/sprites" });

    expect(getOffsets("pikachu")).toEqual({ footOffsetY: 4, headOffsetY: -6, shadowSize: 2 });
    expect(getPortraitCell("pikachu")).toEqual({ col: 3, row: 1, cols: 32, cell: 40 });
    expect(getPortraitCell("missingno")).toBeNull();
    expect(getPortraitSheetUrl()).toBe("assets/sprites/portraits.webp?v=aaaa1111");
    expect(getItemIconCell("life-orb")).toEqual({ col: 2, row: 1, cols: 16, cell: 24 });
    expect(getItemIconCell("nonexistent-item")).toBeNull();
    expect(getItemIconSheetUrl()).toBe("assets/sprites/item-icons.png?v=bbbb2222");
  });
});

describe("a release under an open page", () => {
  const RAICHU_JSON = { frames: {}, meta: { size: { w: 48, h: 48 } } };
  const NEW_IMAGE_BYTES = 6;

  /** The server moves on to a generation file of another size, with the manifest that describes it. */
  async function release(options: { version?: number } = {}) {
    const { files, manifest } = await buildBundle();
    const block = await gzip(JSON.stringify({ pikachu: RAICHU_JSON }));
    const bytes = new Uint8Array(NEW_IMAGE_BYTES + block.length);
    bytes.set(block, NEW_IMAGE_BYTES);
    const released = {
      ...manifest,
      version: options.version ?? manifest.version,
      files: {
        ...manifest.files,
        "gen-1": { json: [NEW_IMAGE_BYTES, block.length], hash: "eeee5555" },
      },
      atlas: { ...manifest.atlas, pikachu: { file: "gen-1", image: [0, NEW_IMAGE_BYTES] } },
      offsets: { pikachu: { footOffsetY: 9, headOffsetY: -9, shadowSize: 1 } },
      portraits: { pikachu: 1 },
    };
    const fetchMock = vi.fn(async (url: string, _init?: RequestInit) => {
      if (url.includes("sprites-gen-1.bin")) {
        return plainResponse(bytes);
      }
      return url.includes(".bin")
        ? plainResponse(files.base)
        : ({ ok: true, json: async () => released } as unknown as Response);
    });
    vi.stubGlobal("fetch", fetchMock);
    return { fetchMock };
  }

  it("reads the manifest again, past the cache, and shows the new sprites", async () => {
    const { createObjectURL } = await stubNetwork();
    await loadSpriteBundle({ version: "v1", basePath: "assets/sprites" });
    const { fetchMock } = await release();

    await loadSprites(["pikachu"]);

    const wholeFiles = fetchMock.mock.calls.filter(([url]) => !url.includes("&part="));
    expect(wholeFiles.map(([url, init]) => [url, init?.cache])).toEqual([
      ["assets/sprites/sprites-gen-1.bin?v=dddd4444", undefined],
      ["assets/sprites/sprites-manifest.json?v=v1", "no-cache"],
      ["assets/sprites/sprites-gen-1.bin?v=eeee5555", "reload"],
    ]);
    expect(getAtlasJson("pikachu")).toEqual(RAICHU_JSON);
    expect(getOffsets("pikachu").footOffsetY).toBe(9);
    getAtlasBlobUrl("pikachu");
    expect(createObjectURL.mock.calls[0]?.[0].size).toBe(NEW_IMAGE_BYTES);
  });

  it("keeps what was in memory: the atlases already there and the portrait sheet", async () => {
    await stubNetwork();
    await loadSpriteBundle({ version: "v1", basePath: "assets/sprites" });
    await release();
    await loadSprites(["pikachu"]);

    expect(getAtlasJson("dummy")).toEqual(DUMMY_JSON);
    expect(getPortraitCell("pikachu")).toEqual({ col: 3, row: 1, cols: 32, cell: 40 });
  });

  it("asks for a page reload when the manifest has changed format", async () => {
    await stubNetwork();
    await loadSpriteBundle({ version: "v1", basePath: "assets/sprites" });
    await release({ version: 5 });

    await expect(loadSprites(["pikachu"])).rejects.toBeInstanceOf(SpriteFilesOutdatedError);
  });

  it("asks for a page reload, without looping, when the file never matches", async () => {
    const { manifest } = await stubNetwork();
    await loadSpriteBundle({ version: "v1", basePath: "assets/sprites" });
    const fetchMock = vi.fn(async (url: string) =>
      url.includes(".bin")
        ? plainResponse(new Uint8Array(3))
        : ({ ok: true, json: async () => manifest } as unknown as Response),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(loadSprites(["pikachu"])).rejects.toBeInstanceOf(SpriteFilesOutdatedError);
    expect(fetchMock.mock.calls.filter(([url]) => !url.includes("&part="))).toHaveLength(3);
  });
});

describe("the parts of a sprite file", () => {
  const IMAGES = {
    bulbasaur: [0, 5],
    charizard: [5, 7],
    "charizard-mega-x": [12, 9],
    squirtle: [21, 4],
  } as const;
  const URL_OF_FILE = "assets/sprites/sprites-gen-1.bin?v=dddd4444";

  const rangeOf = (init?: RequestInit): string | null => new Headers(init?.headers).get("range");

  /** A file of four sprites; `serve` answers a range as the host would. */
  async function stubParts(
    serve: (range: string, bytes: Uint8Array) => Response = (range, bytes) => {
      const [start = 0, last = 0] = range.replace("bytes=", "").split("-").map(Number);
      return partResponse(
        bytes.subarray(start, last + 1),
        `bytes ${start}-${last}/${bytes.length}`,
      );
    },
  ) {
    const { files, manifest } = await buildBundle();
    const block = await gzip(
      JSON.stringify(Object.fromEntries(Object.keys(IMAGES).map((id) => [id, { id }]))),
    );
    const bytes = new Uint8Array(25 + block.length);
    bytes.set(block, 25);
    const served = {
      ...manifest,
      files: { ...manifest.files, "gen-1": { json: [25, block.length], hash: "dddd4444" } },
      atlas: {
        dummy: manifest.atlas.dummy,
        ...Object.fromEntries(
          Object.entries(IMAGES).map(([id, image]) => [id, { file: "gen-1", image }]),
        ),
      },
    };
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.includes("sprites-gen-1.bin")) {
        const range = rangeOf(init);
        return range === null ? plainResponse(bytes) : serve(range, bytes);
      }
      return url.includes(".bin")
        ? plainResponse(files.base)
        : ({ ok: true, json: async () => served } as unknown as Response);
    });
    vi.stubGlobal("fetch", fetchMock);
    const createObjectURL = vi.fn((_blob: Blob) => "blob:mock");
    vi.stubGlobal("URL", { createObjectURL, revokeObjectURL: vi.fn() });
    await loadSpriteBundle({ version: "v1", basePath: "assets/sprites" });
    fetchMock.mockClear();
    const rangesAsked = (): (string | null)[] =>
      fetchMock.mock.calls.map(([, init]) => rangeOf(init));
    return { fetchMock, createObjectURL, rangesAsked, jsonRange: `bytes=25-${bytes.length - 1}` };
  }

  function partResponse(bytes: Uint8Array, contentRange: string): Response {
    return {
      ok: true,
      status: 206,
      headers: { get: (name: string) => (name === "content-range" ? contentRange : null) },
      body: null,
      arrayBuffer: async () => bytes.slice().buffer,
    } as unknown as Response;
  }

  it("downloads a species with its forms, and not its neighbours", async () => {
    const { createObjectURL, rangesAsked, jsonRange } = await stubParts();

    await loadSprites(["charizard"]);

    expect(rangesAsked()).toEqual(["bytes=5-20", jsonRange]);
    expect(getAtlasJson("charizard-mega-x")).toEqual({ id: "charizard-mega-x" });
    getAtlasBlobUrl("charizard");
    getAtlasBlobUrl("charizard-mega-x");
    expect(createObjectURL.mock.calls.map(([blob]) => blob.size)).toEqual([7, 9]);
    expect(() => getAtlasBlobUrl("squirtle")).toThrow("not loaded");
  });

  it("asks for nothing twice: neither a species in memory nor the JSON of its file", async () => {
    const { rangesAsked, jsonRange } = await stubParts();

    await Promise.all([loadSprites(["charizard"]), loadSprites(["charizard-mega-x"])]);
    await loadSprites(["charizard", "squirtle"]);

    expect(rangesAsked()).toEqual(["bytes=5-20", jsonRange, "bytes=21-24"]);
    expect(getAtlasJson("charizard")).toEqual({ id: "charizard" });
  });

  it.each([
    ["ignores ranges", (_: string, bytes: Uint8Array) => plainResponse(bytes)],
    [
      "cuts a compressed copy of the file",
      (range: string) => partResponse(new Uint8Array(16), `${range.replace("=", " ")}/12`),
    ],
    [
      "sends less than it says",
      (range: string, bytes: Uint8Array) =>
        partResponse(new Uint8Array(1), `${range.replace("=", " ")}/${bytes.length}`),
    ],
  ])(
    "takes the whole file from a host that %s, and asks it for no other part",
    async (_, serve) => {
      const { createObjectURL, fetchMock } = await stubParts(serve);

      await loadSprites(["charizard"]);
      await loadSprites(["squirtle"]);

      expect(fetchMock.mock.calls.map(([url]) => url).slice(2)).toEqual([URL_OF_FILE]);
      getAtlasBlobUrl("charizard");
      getAtlasBlobUrl("squirtle");
      expect(createObjectURL.mock.calls.map(([blob]) => blob.size)).toEqual([7, 4]);
    },
  );

  it("completes with the whole file one it has parts of, once a part is refused", async () => {
    const { fetchMock } = await stubParts();
    await loadSprites(["charizard"]);
    fetchMock.mockImplementationOnce(
      async () => ({ ok: false, status: 503, body: null, headers: new Headers() }) as Response,
    );

    await loadSprites(["squirtle"]);

    expect(fetchMock.mock.calls.at(-1)?.[0]).toBe(URL_OF_FILE);
    expect(() => getAtlasBlobUrl("squirtle")).not.toThrow();
    expect(() => getAtlasBlobUrl("charizard")).not.toThrow();
  });

  it("never mixes two releases in a file it has parts of", async () => {
    const { createObjectURL } = await stubParts();
    await loadSprites(["charizard"]);
    getAtlasBlobUrl("charizard");
    const { manifest } = await buildBundle();
    const block = await gzip(
      JSON.stringify({ charizard: { id: "new charizard" }, squirtle: { id: "new squirtle" } }),
    );
    const bytes = new Uint8Array(30 + block.length);
    bytes.set(block, 30);
    const released = {
      ...manifest,
      files: { ...manifest.files, "gen-1": { json: [30, block.length], hash: "eeee5555" } },
      atlas: {
        charizard: { file: "gen-1", image: [0, 18] },
        squirtle: { file: "gen-1", image: [18, 12] },
      },
    };
    vi.stubGlobal("fetch", async (url: string) =>
      url.includes(".bin")
        ? plainResponse(bytes)
        : ({ ok: true, json: async () => released } as unknown as Response),
    );

    await loadSprites(["squirtle"]);

    getAtlasBlobUrl("charizard");
    getAtlasBlobUrl("squirtle");
    expect(createObjectURL.mock.calls.map(([blob]) => blob.size)).toEqual([7, 18, 12]);
    expect(getAtlasJson("charizard")).toEqual({ id: "new charizard" });
  });
});

describe("sprite-bundle generations", () => {
  it("downloads a generation once, even for concurrent callers", async () => {
    const { fetchMock } = await stubNetwork();
    await loadSpriteBundle({ version: "v1-2 b", basePath: "assets/sprites" });

    await Promise.all([loadSprites(["pikachu"]), loadSprites(["pikachu", "missingno"])]);
    await loadSprites(["pikachu"]);

    expect(generationFetches(fetchMock)).toBe(1);
    expect(getAtlasJson("pikachu")).toEqual(PIKACHU_JSON);
  });

  it("mints one WebP blob URL per sprite", async () => {
    const { createObjectURL } = await stubNetwork();
    await loadSpriteBundle({ version: "v1-2 b", basePath: "assets/sprites" });
    await loadSprites(["pikachu"]);

    expect(getAtlasBlobUrl("pikachu")).toBe("blob:mock");
    getAtlasBlobUrl("pikachu");

    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(createObjectURL.mock.calls[0]?.[0].type).toBe("image/webp");
  });

  it("retries a generation whose download failed", async () => {
    const { fetchMock } = await stubNetwork({ failGenerationOnce: true });
    await loadSpriteBundle({ version: "v1-2 b", basePath: "assets/sprites" });

    await expect(loadSprites(["pikachu"])).rejects.toThrow(/503/);
    await loadSprites(["pikachu"]);

    expect(generationFetches(fetchMock)).toBe(2);
    expect(getAtlasJson("pikachu")).toEqual(PIKACHU_JSON);
  });
});

describe("sprite-bundle streaming path (content-length present)", () => {
  it("reads the base file via the progress reader and reports fractions", async () => {
    const { files, manifest } = await buildBundle();
    const half = Math.floor(files.base.length / 2);
    const chunks = [files.base.subarray(0, half), files.base.subarray(half)];
    let next = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        if (url.endsWith("sprites-base.bin?v=cccc3333")) {
          return {
            ok: true,
            headers: {
              get: (name: string) => (name === "content-length" ? String(files.base.length) : null),
            },
            body: {
              getReader: () => ({
                read: async () =>
                  next < chunks.length
                    ? { done: false, value: chunks[next++] }
                    : { done: true, value: undefined },
              }),
            },
            arrayBuffer: async () => {
              throw new Error("must not be called when streaming");
            },
          } as unknown as Response;
        }
        return { ok: true, json: async () => manifest } as unknown as Response;
      }),
    );
    vi.stubGlobal("URL", { createObjectURL: vi.fn(() => "blob:mock"), revokeObjectURL: vi.fn() });

    const progress: number[] = [];
    await loadSpriteBundle({
      version: "v1-2 b",
      basePath: "assets/sprites",
      onProgress: (f) => progress.push(f),
    });

    expect(progress.at(-1)).toBe(1);
    expect(getAtlasJson("dummy")).toEqual(DUMMY_JSON);
  });
});
