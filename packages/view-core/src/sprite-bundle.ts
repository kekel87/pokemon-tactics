/**
 * Sprite bundle loader (plans 135, 267) — engine-agnostic.
 *
 * Built by `scripts/pack-sprites.ts`:
 *   - `sprites-manifest.json` — file + byte range per atlas, JSON block per file, PMD offsets,
 *                               portrait cell index.
 *   - `sprites-base.bin`      — the Clonage doll, downloaded at boot (splash).
 *   - `sprites-dex-<n>.bin`   — one per ten Pokédex numbers; a battle downloads its species' parts
 *                               of it (`loadSprites`), once per session.
 *   - `sprites-trainer-<id>.bin` — one per trainer, downloaded the same way.
 *   - `portraits.webp`, `item-icons.png` — single sheets.
 *
 * A sprite file holds its atlases as lossless WebP, then one gzip block with their JSON, inflated
 * by the browser (`DecompressionStream`) when the file arrives. Once a file is in, every read is
 * synchronous: blob URLs and parsed JSON come from memory. Texture upload to the GPU stays lazy
 * (only combatants). No CDN: what was read once comes from the browser at the next visit.
 *
 * The parts are HTTP ranges. A host that ignores them, or cuts a compressed copy of the file, gives
 * itself away by its answer: the whole file is then downloaded.
 *
 * The file names never change, so every URL says which content it wants (`?v=`): the manifest by the
 * game's version, the files by the content hash the manifest gives. A file left in the browser's cache
 * by a former release is thus never read with this release's ranges and cells.
 */

import { getMegaHolderId } from "@pokemon-tactic/data";
import { fetchFilePart } from "./file-part.js";
import type { AtlasJson } from "./pmd-animation-controller.js";

/** Byte range `[offset, length]` into one sprite file. */
type ByteRange = [number, number];

interface SpriteManifestEntry {
  /** Sprite file key (`base`, `dex-<n>`, `trainer-<id>`): the atlas lives in `sprites-<file>.bin`. */
  file: string;
  /** The lossless WebP atlas. */
  image: ByteRange;
}

export interface SpriteOffsets {
  footOffsetY: number;
  headOffsetY: number;
  shadowSize: number;
  /**
   * The head's pixel (from the frame's top-left) on each attack animation's hit frame, per PMD
   * direction (plan 234): where a move effect leaves from. Absent from older bundles.
   */
  attackHeads?: Record<string, Partial<Record<string, readonly [number, number]>>>;
}

/** Cell geometry into `portraits.webp` for CSS `background-position`. */
export interface PortraitCell {
  col: number;
  row: number;
  cols: number;
  cell: number;
}

interface SpriteManifest {
  version: number;
  portraitGrid: { cols: number; cell: number; hash: string };
  itemIconGrid: { cols: number; cell: number; hash: string };
  /** Per sprite file: the byte range of its gzip JSON block, and its content hash. */
  files: Record<string, { json: ByteRange; hash: string }>;
  atlas: Record<string, SpriteManifestEntry>;
  offsets: Record<string, SpriteOffsets>;
  portraits: Record<string, number>;
  itemIcons: Record<string, number>;
}

/** What is in memory of one sprite file: some of its images, and the parsed JSON of every atlas in it. */
interface LoadedSpriteFile {
  /** The manifest whose ranges describe these images. */
  manifest: SpriteManifest;
  images: Map<string, Uint8Array<ArrayBuffer>>;
  jsonById: Record<string, AtlasJson>;
  /** False while only some families are in: the others are still to be downloaded. */
  isWhole: boolean;
}

/** Where the files come from. `latest` replaces the boot manifest once a release has gone out. */
interface SpriteSource {
  basePath: string;
  version: string;
  latest: SpriteManifest;
  refreshing: Promise<SpriteManifest> | null;
  /** False once the host has answered a range with something else: whole files from then on. */
  servesParts: boolean;
}

interface LoadedBundle {
  source: SpriteSource;
  /** The boot manifest: the one the portrait and icon sheets in memory follow. */
  manifest: SpriteManifest;
  portraitSheetUrl: string;
  itemIconSheetUrl: string;
}

/** Optional progress reporter for the splash screen: fraction in [0, 1]. */
export type SpriteBundleProgress = (fraction: number) => void;

/**
 * The server's sprite files no longer match this page, even after reading the manifest again: a
 * release went out while the tab was open. Only a page reload gets out of it.
 */
export class SpriteFilesOutdatedError extends Error {}

const DEFAULT_BASE_PATH = "assets/sprites";
/** The file loaded at boot: the Clonage doll. */
const BASE_FILE = "base";
/** A trainer fills a file alone: nothing to gain from its parts. */
const TRAINER_FILE_PREFIX = "trainer-";

let bundle: LoadedBundle | null = null;
let loadPromise: Promise<void> | null = null;
const loadedFiles = new Map<string, LoadedSpriteFile>();
/**
 * In-flight downloads, of a file or of a family's part of it, shared by concurrent callers; a failure
 * clears its entry so a retry re-fetches.
 */
const pendingFiles = new Map<string, Promise<void>>();
// Per-Pokemon blob URLs minted from file slices, kept for the whole session: one URL per id,
// SHARED across every billboard of that species (e.g. two Pikachu), so it is never revoked while
// a battle could reference it. Each billboard makes its own Babylon `Texture` over the shared URL
// (independent UV, shared GPU texture) and disposes that texture on teardown — freeing VRAM while
// the cheap URL string is reused next battle. Only `resetSpriteBundleForTest` revokes them.
const atlasBlobUrls = new Map<string, string>();

/** Read a file with progress, falling back to a plain `arrayBuffer()` when the stream/length is unavailable. */
async function fetchBytesWithProgress(
  url: string,
  onProgress?: SpriteBundleProgress,
  init?: RequestInit,
): Promise<Uint8Array<ArrayBuffer>> {
  const response = await fetch(url, init);
  if (!response.ok) {
    throw new Error(
      `Failed to fetch sprite file ${url}: ${response.status} ${response.statusText}`,
    );
  }
  const total = Number(response.headers.get("content-length") ?? 0);
  // Only acquire the reader when we can show real progress (content-length known). Acquiring
  // it locks the body, so when length is absent (gzip / chunked transfer — common on CDNs and
  // the dev server) we must fall back to `arrayBuffer()` WITHOUT having locked the stream,
  // otherwise it throws "body stream is locked" and the splash fails to load.
  const reader = onProgress && total > 0 ? response.body?.getReader() : undefined;
  if (!reader) {
    const buffer = new Uint8Array(await response.arrayBuffer());
    onProgress?.(1);
    return buffer;
  }
  const chunks: Uint8Array[] = [];
  let received = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    chunks.push(value);
    received += value.length;
    onProgress?.(Math.min(1, received / total));
  }
  const merged = new Uint8Array(received);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.length;
  }
  return merged;
}

function sliceRange(
  bytes: Uint8Array<ArrayBuffer>,
  [offset, length]: ByteRange,
): Uint8Array<ArrayBuffer> {
  return bytes.subarray(offset, offset + length);
}

/** Inflates a file's gzip JSON block with the browser's own decoder. */
async function inflateJsonBlock(
  block: Uint8Array<ArrayBuffer>,
): Promise<Record<string, AtlasJson>> {
  const stream = new Blob([block]).stream().pipeThrough(new DecompressionStream("gzip"));
  return JSON.parse(await new Response(stream).text()) as Record<string, AtlasJson>;
}

async function fetchManifest(
  basePath: string,
  version: string,
  init?: RequestInit,
): Promise<SpriteManifest> {
  const response = await fetch(
    `${basePath}/sprites-manifest.json?v=${encodeURIComponent(version)}`,
    init,
  );
  if (!response.ok) {
    throw new Error(`Failed to fetch sprite manifest: ${response.status}`);
  }
  return (await response.json()) as SpriteManifest;
}

function fileDescriptor(manifest: SpriteManifest, key: string): SpriteManifest["files"][string] {
  const descriptor = manifest.files[key];
  if (!descriptor) {
    throw new Error(`Sprite file "${key}" not in manifest.`);
  }
  return descriptor;
}

/** The JSON block closes the file: bytes of another length are another version of it. */
function isDescribedBy(bytes: Uint8Array, manifest: SpriteManifest, key: string): boolean {
  const [offset, length] = fileDescriptor(manifest, key).json;
  return bytes.length === offset + length;
}

/** The manifest that replaced `stale` on the server, read once past the browser's cache. */
function refreshManifest(source: SpriteSource, stale: SpriteManifest): Promise<SpriteManifest> {
  if (source.latest !== stale) {
    return Promise.resolve(source.latest);
  }
  source.refreshing ??= fetchManifest(source.basePath, source.version, { cache: "no-cache" })
    .then((manifest) => {
      if (manifest.version !== stale.version) {
        throw new SpriteFilesOutdatedError("The sprite files have changed format.");
      }
      source.latest = manifest;
      return manifest;
    })
    .finally(() => {
      source.refreshing = null;
    });
  return source.refreshing;
}

function spriteFileUrl(basePath: string, key: string, hash: string): string {
  return `${basePath}/sprites-${key}.bin?v=${hash}`;
}

/**
 * One sprite file with the manifest that describes it. A tab left open during a release holds the
 * former manifest while the server already has the new files: the manifest is then read again, and the
 * file with it. `early`: its download, when it started before the manifest came in.
 */
async function fetchSpriteFile(
  source: SpriteSource,
  key: string,
  onProgress?: SpriteBundleProgress,
  early?: Promise<Uint8Array<ArrayBuffer>>,
): Promise<{ manifest: SpriteManifest; bytes: Uint8Array<ArrayBuffer> }> {
  const known = source.latest;
  const download = (
    manifest: SpriteManifest,
    init?: RequestInit,
  ): Promise<Uint8Array<ArrayBuffer>> =>
    fetchBytesWithProgress(
      spriteFileUrl(source.basePath, key, fileDescriptor(manifest, key).hash),
      onProgress,
      init,
    );
  const bytes = await (early ?? download(known));
  if (isDescribedBy(bytes, known, key)) {
    return { manifest: known, bytes };
  }
  const manifest = await refreshManifest(source, known);
  const newBytes = await download(manifest, { cache: "reload" });
  if (!isDescribedBy(newBytes, manifest, key)) {
    throw new SpriteFilesOutdatedError(`Sprite file "${key}" does not match its manifest.`);
  }
  return { manifest, bytes: newBytes };
}

/** Downloads one sprite file and parses its JSON block, once (concurrent callers share it). */
function loadSpriteFile(
  source: SpriteSource,
  key: string,
  onProgress?: SpriteBundleProgress,
  early?: Promise<Uint8Array<ArrayBuffer>>,
): Promise<void> {
  if (loadedFiles.get(key)?.isWhole) {
    onProgress?.(1);
    return Promise.resolve();
  }
  const pending = pendingFiles.get(key);
  if (pending) {
    return pending;
  }
  const download = (async () => {
    const { manifest, bytes } = await fetchSpriteFile(source, key, onProgress, early);
    const { json } = fileDescriptor(manifest, key);
    const jsonById = await inflateJsonBlock(sliceRange(bytes, json));
    const images = new Map(
      Object.entries(manifest.atlas)
        .filter(([, entry]) => entry.file === key)
        .map(([id, entry]) => [id, sliceRange(bytes, entry.image)]),
    );
    const replaced = loadedFiles.get(key);
    if (replaced && replaced.manifest !== manifest) {
      // Cut by the former release: this one's JSON does not describe them. Not revoked, a battle may
      // still show them.
      for (const id of replaced.images.keys()) {
        atlasBlobUrls.delete(id);
      }
    }
    loadedFiles.set(key, { manifest, images, jsonById, isWhole: true });
  })().finally(() => {
    pendingFiles.delete(key);
  });
  pendingFiles.set(key, download);
  return download;
}

/**
 * What a species shares with its forms, downloaded together so that none is missing when a battle
 * changes one: the first word of their ids. It may bring in a namesake (Porygon-Z with Porygon).
 */
function familyOf(id: string): string {
  return id.split("-", 1)[0] ?? id;
}

/** One range of a sprite file, or null when its host cannot serve it. */
async function fetchPart(
  source: SpriteSource,
  key: string,
  range: ByteRange,
): Promise<Uint8Array<ArrayBuffer> | null> {
  const { hash, json } = fileDescriptor(source.latest, key);
  const url = spriteFileUrl(source.basePath, key, hash);
  const part = await fetchFilePart(url, range, json[0] + json[1]);
  source.servesParts &&= part !== null;
  return part;
}

/** Downloads a family's part of a sprite file, once; the whole file when its host cannot serve parts. */
function loadFamily(source: SpriteSource, key: string, family: string): Promise<void> {
  const pendingKey = `${key}/${family}`;
  const pending = pendingFiles.get(key) ?? pendingFiles.get(pendingKey);
  if (pending) {
    return pending;
  }
  const download = (async () => {
    const manifest = source.latest;
    const members = Object.entries(manifest.atlas).filter(
      ([id, entry]) => entry.file === key && familyOf(id) === family,
    );
    const start = Math.min(...members.map(([, { image }]) => image[0]));
    const end = Math.max(...members.map(([, { image }]) => image[0] + image[1]));
    const loaded = loadedFiles.get(key);
    const [bytes, jsonById] = await Promise.all([
      fetchPart(source, key, [start, end - start]),
      loaded?.jsonById ??
        fetchPart(source, key, fileDescriptor(manifest, key).json).then(
          (block) => block && inflateJsonBlock(block),
        ),
    ]);
    if (bytes === null || jsonById === null) {
      await loadSpriteFile(source, key);
      return;
    }
    const file = loadedFiles.get(key) ?? {
      manifest,
      images: new Map(),
      jsonById,
      isWhole: false,
    };
    if (file.manifest !== manifest) {
      // A release went out since the first parts: the two do not mix.
      await loadSpriteFile(source, key);
      return;
    }
    for (const [id, { image }] of members) {
      file.images.set(id, sliceRange(bytes, [image[0] - start, image[1]]));
    }
    loadedFiles.set(key, file);
  })().finally(() => {
    pendingFiles.delete(pendingKey);
  });
  pendingFiles.set(pendingKey, download);
  return download;
}

/**
 * Download the manifest and the base file (the doll) once. Idempotent: concurrent / repeat
 * calls share the same in-flight promise. Rejects on network/parse failure (the splash surfaces a
 * retry). The other files come later, through `loadSprites`.
 */
export function loadSpriteBundle(options: {
  /** The game's version, for the manifest's URL. */
  version: string;
  /** The base file's content hash, known at build time: it then downloads alongside the manifest. */
  baseHash?: string;
  basePath?: string;
  onProgress?: SpriteBundleProgress;
}): Promise<void> {
  if (bundle && loadedFiles.has(BASE_FILE)) {
    options.onProgress?.(1);
    return Promise.resolve();
  }
  if (loadPromise) {
    return loadPromise;
  }
  const basePath = options.basePath ?? DEFAULT_BASE_PATH;
  loadPromise = (async () => {
    const { version, baseHash, onProgress } = options;
    const early =
      baseHash === undefined
        ? undefined
        : fetchBytesWithProgress(spriteFileUrl(basePath, BASE_FILE, baseHash), onProgress);
    // Awaited once the manifest is in: until then its failure is not a crash.
    early?.catch(() => undefined);
    const source: SpriteSource = {
      basePath,
      version,
      latest: await fetchManifest(basePath, version),
      refreshing: null,
      servesParts: true,
    };
    await loadSpriteFile(source, BASE_FILE, onProgress, early);
    const manifest = source.latest;
    bundle = {
      source,
      manifest,
      portraitSheetUrl: `${basePath}/portraits.webp?v=${manifest.portraitGrid.hash}`,
      itemIconSheetUrl: `${basePath}/item-icons.png?v=${manifest.itemIconGrid.hash}`,
    };
  })();
  // On failure, clear the latch so a retry can re-attempt.
  loadPromise = loadPromise.catch((error: unknown) => {
    loadPromise = null;
    throw error;
  });
  return loadPromise;
}

/**
 * Whose picture stands for `id` in `drawn`: its own, or its holder's for a Mega nobody has drawn yet.
 * The day its atlas joins the bundle, it is shown without a line to change.
 */
function drawnId(drawn: Readonly<Record<string, unknown>>, id: string): string {
  return drawn[id] === undefined ? (getMegaHolderId(id) ?? id) : id;
}

/**
 * Download the sprites of `ids` that are not in memory yet, with those of their forms. Ids absent
 * from the bundle are skipped, as `hasSprite` reports them.
 */
export function loadSprites(ids: Iterable<string>): Promise<void> {
  const loaded = requireBundle();
  const downloads: Promise<void>[] = [];
  for (const id of ids) {
    const spriteId = drawnId(loaded.manifest.atlas, id);
    const entry = loaded.manifest.atlas[spriteId];
    if (entry && !loadedFiles.get(entry.file)?.images.has(spriteId)) {
      downloads.push(
        loaded.source.servesParts && !entry.file.startsWith(TRAINER_FILE_PREFIX)
          ? loadFamily(loaded.source, entry.file, familyOf(spriteId))
          : loadSpriteFile(loaded.source, entry.file),
      );
    }
  }
  return Promise.all(downloads).then(() => undefined);
}

export function hasSprite(id: string): boolean {
  const atlas = bundle?.manifest.atlas;
  return atlas !== undefined && atlas[drawnId(atlas, id)] !== undefined;
}

function requireBundle(): LoadedBundle {
  if (!bundle) {
    throw new Error("Sprite bundle not loaded — call loadSpriteBundle() at boot first.");
  }
  return bundle;
}

/** The image of `id` and the JSON of its file; throws if `loadSprites` has not brought it in. */
function requireLoadedSprite(id: string): {
  image: Uint8Array<ArrayBuffer>;
  jsonById: Record<string, AtlasJson>;
} {
  const key = requireBundle().manifest.atlas[id]?.file;
  if (key === undefined) {
    throw new Error(`Sprite "${id}" not in bundle.`);
  }
  const file = loadedFiles.get(key);
  if (!file) {
    throw new Error(`Sprite "${id}" not loaded — await loadSprites() first.`);
  }
  if (file.manifest.atlas[id]?.file !== key) {
    throw new SpriteFilesOutdatedError(`Sprite "${id}" has left its file.`);
  }
  const image = file.images.get(id);
  if (!image) {
    throw new Error(`Sprite "${id}" not loaded — await loadSprites() first.`);
  }
  return { image, jsonById: file.jsonById };
}

/** Slice `id`'s WebP atlas into a reusable object URL (minted once per id). */
export function getAtlasBlobUrl(id: string): string {
  const existing = atlasBlobUrls.get(id);
  if (existing) {
    return existing;
  }
  const { image } = requireLoadedSprite(id);
  // Blob copies the bytes it is given: the downloaded buffer stays the only long-lived copy.
  const blob = new Blob([image], { type: "image/webp" });
  const url = URL.createObjectURL(blob);
  atlasBlobUrls.set(id, url);
  return url;
}

export function getAtlasJson(id: string): AtlasJson {
  const json = requireLoadedSprite(id).jsonById[id];
  if (!json) {
    throw new Error(`Sprite "${id}" has no atlas JSON in its file.`);
  }
  return json;
}

export function getOffsets(id: string): SpriteOffsets {
  const { manifest } = requireBundle();
  const file = loadedFiles.get(manifest.atlas[id]?.file ?? "");
  return (
    (file?.manifest ?? manifest).offsets[id] ?? { footOffsetY: 4, headOffsetY: 0, shadowSize: 1 }
  );
}

/**
 * Everything a renderer needs to show `id` (its file loaded): WebP blob URL + atlas JSON + offsets.
 * `isStandIn`: a Mega without a sprite of its own, shown with its species'.
 */
export function getResolvedAtlas(id: string): {
  atlasBlobUrl: string;
  atlasJson: AtlasJson;
  offsets: SpriteOffsets;
  isStandIn: boolean;
} {
  const spriteId = drawnId(requireBundle().manifest.atlas, id);
  return {
    atlasBlobUrl: getAtlasBlobUrl(spriteId),
    atlasJson: getAtlasJson(spriteId),
    offsets: getOffsets(spriteId),
    isStandIn: spriteId !== id,
  };
}

export function getPortraitSheetUrl(): string {
  return requireBundle().portraitSheetUrl;
}

/** Cell of `id` in `portraits.webp` (for CSS background-position), or null if it has no portrait. */
export function getPortraitCell(id: string): PortraitCell | null {
  const loaded = requireBundle();
  const { portraits } = loaded.manifest;
  const index = portraits[drawnId(portraits, id)];
  if (index === undefined) {
    return null;
  }
  const { cols, cell } = loaded.manifest.portraitGrid;
  return { col: index % cols, row: Math.floor(index / cols), cols, cell };
}

export function getItemIconSheetUrl(): string {
  return requireBundle().itemIconSheetUrl;
}

/** Cell of `itemId` in `item-icons.png`, or null if it has no icon. */
export function getItemIconCell(itemId: string): PortraitCell | null {
  const loaded = requireBundle();
  const grid = loaded.manifest.itemIconGrid;
  const index = loaded.manifest.itemIcons[itemId];
  if (index === undefined) {
    return null;
  }
  const { cols, cell } = grid;
  return { col: index % cols, row: Math.floor(index / cols), cols, cell };
}

/** Test-only: reset module state so each test starts from an unloaded bundle. */
export function resetSpriteBundleForTest(): void {
  for (const url of atlasBlobUrls.values()) {
    URL.revokeObjectURL(url);
  }
  atlasBlobUrls.clear();
  loadedFiles.clear();
  pendingFiles.clear();
  bundle = null;
  loadPromise = null;
}
