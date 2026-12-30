/**
 * Sprite bundle packer (plans 135, 267).
 *
 * Reads the per-Pokemon sprite folders emitted by `extract-sprites.ts`
 * (`assets-src/sprites/pokemon/<name>/{atlas.png,atlas.json,offsets.json,portrait-normal.png}`)
 * and the item icons emitted by `extract-item-icons.ts` (`assets-src/sprites/item-icons/`),
 * and packs them into shipped files under `packages/app/public/assets/sprites/`, so the
 * itch.io 1000-file limit no longer scales with the roster size:
 *
 *   - `sprites-base.bin`       — the Clonage doll (`dummy`), loaded at boot.
 *   - `sprites-trainer-<id>.bin` — one per trainer, loaded when a battle shows it.
 *   - `sprites-dex-<n>.bin`    — one per ten Pokédex numbers from <n> on (a form follows its
 *                                species), loaded when a battle needs it. Each file holds its atlases as
 *                                lossless WebP end to end, then ONE gzip block with the pruned JSON
 *                                (`frame` + `meta`, all the runtime reads) of every atlas in it.
 *   - `sprites-manifest.json`  — light index: file + byte range per atlas, JSON block per file,
 *                                PMD offsets, portrait cell index.
 *   - `portraits.webp`         — single sheet of the 40x40 portraits (grid).
 *
 * Runtime: packages/view-core/src/sprite-bundle.ts. The sources live gitignored in
 * `assets-src/sprites/` (plan 237), outside `public/`, so Vite never copies them into a build.
 *
 * Usage: pnpm pack-sprites   (run after `pnpm extract-sprites`)
 *        pnpm pack-sprites --trainers [red,blue]   (these trainers alone, all by default)
 */

import { existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { gzipSync } from "node:zlib";
import sharp from "sharp";
import { HeldItemId } from "../packages/core/src/enums/held-item-id.js";
import { TRAINER_SPRITE_ID_PREFIX } from "../packages/view-core/src/constants.js";
import { contentHash } from "./content-hash.js";
import { pokedexFileKey } from "./pokedex-generations.js";
import { convertSpriteKilnAtlas, type SpriteKilnAtlas } from "./trainer-atlas.js";

interface SpriteConfig {
  pokedexEntries: { name: string; number: string; form?: string }[];
  outputDir: string;
  itemIconsDir: string;
}

/** Byte range `[offset, length]` into one sprite file. */
type ByteRange = [number, number];

interface ManifestEntry {
  /** Sprite file key: `base`, `dex-<n>` or `trainer-<id>` (`sprites-<file>.bin`). */
  file: string;
  /** The lossless WebP atlas. */
  image: ByteRange;
}

interface PrunedAtlasJson {
  frames: Record<string, { frame: { x: number; y: number; w: number; h: number } }>;
  meta: unknown;
}

interface SpriteOffsets {
  footOffsetY: number;
  headOffsetY: number;
  shadowSize: number;
  /** Head pixel on each attack animation's hit frame, per direction (plan 234). */
  attackHeads?: Record<string, Record<string, [number, number]>>;
}

interface SpriteManifest {
  version: number;
  /** Grid geometry of `portraits.webp`. */
  portraitGrid: { cols: number; cell: number; hash: string };
  /** Grid geometry of `item-icons.png`. */
  itemIconGrid: { cols: number; cell: number; hash: string };
  /** Per sprite file: the byte range of its gzip JSON block, and its content hash. */
  files: Record<string, { json: ByteRange; hash: string }>;
  /** Per-Pokemon file and byte range. */
  atlas: Record<string, ManifestEntry>;
  /** Per-Pokemon PMD grounding offsets (small — inlined here, not in the .bin). */
  offsets: Record<string, SpriteOffsets>;
  /** Per-Pokemon portrait cell index into `portraits.webp`. */
  portraits: Record<string, number>;
  /** Per-item icon cell index into `item-icons.png` (keyed by HeldItemId). */
  itemIcons: Record<string, number>;
}

const ROOT_DIR = resolve(import.meta.dirname, "..");
/** Where the shipped bundle is written — independent of the sources' `outputDir`. */
const BUNDLE_DIR = join(ROOT_DIR, "packages/app/public/assets/sprites");
const MANIFEST_VERSION = 4;
const PORTRAIT_CELL = 40;
const PORTRAIT_COLS = 32;
const ITEM_ICON_CELL = 24;
const ITEM_ICON_COLS = 16;
/** SpriteKiln trainer sources (plan 252), one `<id>/atlas.{png,json}` folder per trainer. */
const TRAINERS_DIR = join(ROOT_DIR, "assets-src/sprites/trainers");
/**
 * PMD anchors a sprite on its shadow centre, a few pixels above the lowest foot pixel (in the 3/4
 * view the feet overlap the shadow); grounding a trainer on its lowest pixel made it float.
 */
const TRAINER_FOOT_SINK_PX = 4;
/** Medium shadow: a trainer stands about as wide as a mid-sized Pokémon. */
const TRAINER_SHADOW_SIZE = 1;
/** The always-loaded file: the Clonage doll. */
const BASE_FILE = "base";
/** Lossless WebP: decodes to the same pixels as the PNG; effort 6 gains 0.1 % for 28× the time. */
const WEBP_OPTIONS: sharp.WebpOptions = { lossless: true, quality: 100, effort: 4 };
/** Atlases encoded at once: sharp queues them on its own thread pool. */
const ENCODE_BATCH = 8;

/** Sprite file of a Pokédex number: `base` for the doll (number 0), else the one of its number. */
function fileForNumber(pokedexNumber: number): string {
  return pokedexNumber <= 0 ? BASE_FILE : pokedexFileKey(pokedexNumber);
}

/** Keeps what the runtime reads: each frame's rectangle and the meta (size, animations). */
function pruneAtlasJson(raw: {
  frames: Record<string, { frame: PrunedAtlasJson["frames"][string]["frame"] }>;
  meta: unknown;
}): PrunedAtlasJson {
  const frames: PrunedAtlasJson["frames"] = {};
  for (const [key, value] of Object.entries(raw.frames)) {
    frames[key] = { frame: value.frame };
  }
  return { frames, meta: raw.meta };
}

/** One sprite file being built: WebP atlases end to end, then the gzip JSON block. */
class SpriteFile {
  private readonly chunks: Buffer[] = [];
  private cursor = 0;
  readonly jsonById: Record<string, PrunedAtlasJson> = {};

  append(buffer: Buffer): ByteRange {
    const range: ByteRange = [this.cursor, buffer.length];
    this.chunks.push(buffer);
    this.cursor += buffer.length;
    return range;
  }

  /** Closes the file: appends the JSON block and returns the bytes and the block's range. */
  finish(): { bytes: Buffer; json: ByteRange } {
    const json = this.append(gzipSync(JSON.stringify(this.jsonById), { level: 9 }));
    return { bytes: Buffer.concat(this.chunks), json };
  }
}

async function encodeWebp(png: Buffer): Promise<Buffer> {
  return sharp(png).webp(WEBP_OPTIONS).toBuffer();
}

function loadConfig(): SpriteConfig {
  const configPath = join(ROOT_DIR, "scripts/sprite-config.json");
  return JSON.parse(readFileSync(configPath, "utf-8")) as SpriteConfig;
}

/**
 * Grounding offsets of a trainer, read from the alpha of its first South idle frame: the PMD
 * convention measures the feet and the head in pixels from the frame centre (feet positive, head
 * negative).
 */
async function measureTrainerOffsets(png: Buffer, atlas: SpriteKilnAtlas): Promise<SpriteOffsets> {
  const idle = atlas.frames.idle_s_0;
  if (!idle) {
    throw new Error("Trainer atlas has no idle_s_0 frame");
  }
  if (idle.trimmed) {
    throw new Error("Trainer idle_s_0 frame is trimmed: offsets need the untrimmed frame");
  }
  const { x, y, w, h } = idle.frame;
  const { data, info } = await sharp(png)
    .extract({ left: x, top: y, width: w, height: h })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let top = h;
  let bottom = -1;
  for (let row = 0; row < info.height; row += 1) {
    for (let col = 0; col < info.width; col += 1) {
      if ((data[(row * info.width + col) * info.channels + 3] ?? 0) > 0) {
        top = Math.min(top, row);
        bottom = Math.max(bottom, row);
      }
    }
  }
  if (bottom < 0) {
    throw new Error("Trainer idle_s_0 frame is fully transparent");
  }
  const center = Math.floor(h / 2);
  return {
    footOffsetY: bottom - center - TRAINER_FOOT_SINK_PX,
    headOffsetY: top - center,
    shadowSize: TRAINER_SHADOW_SIZE,
  };
}

/** Names to pack, in `sprite-config` order, restricted to folders that actually carry an atlas. */
function resolvePackOrder(config: SpriteConfig, spritesRoot: string): string[] {
  const ordered = config.pokedexEntries.map((entry) => entry.name);
  // Any extra folder on disk not listed in the config (manual additions) is appended,
  // sorted, so the bundle stays deterministic and nothing silently drops out.
  const onDisk = readdirSync(spritesRoot).filter((name) =>
    statSync(join(spritesRoot, name)).isDirectory(),
  );
  const extra = onDisk.filter((name) => !ordered.includes(name)).sort();
  return [...ordered, ...extra].filter((name) => existsSync(join(spritesRoot, name, "atlas.png")));
}

function drawnTrainerIds(): string[] {
  return existsSync(TRAINERS_DIR)
    ? readdirSync(TRAINERS_DIR)
        .filter((id) => existsSync(join(TRAINERS_DIR, id, "atlas.png")))
        .sort()
    : [];
}

/** Adds one trainer to its own sprite file, and to the manifest's index and offsets. */
async function packTrainer(
  trainerId: string,
  fileFor: (key: string) => SpriteFile,
  atlas: SpriteManifest["atlas"],
  offsets: SpriteManifest["offsets"],
): Promise<void> {
  const trainerDirectory = join(TRAINERS_DIR, trainerId);
  const pngBuffer = readFileSync(join(trainerDirectory, "atlas.png"));
  const source = JSON.parse(
    readFileSync(join(trainerDirectory, "atlas.json"), "utf-8"),
  ) as SpriteKilnAtlas;
  const id = `${TRAINER_SPRITE_ID_PREFIX}${trainerId}`;
  const file = fileFor(id);
  atlas[id] = { file: id, image: file.append(await encodeWebp(pngBuffer)) };
  file.jsonById[id] = pruneAtlasJson(convertSpriteKilnAtlas(source));
  offsets[id] = await measureTrainerOffsets(pngBuffer, source);
}

/**
 * Repacks these trainers alone and leaves every other file of the bundle as it is: the Pokémon and
 * item sources are gitignored, so a machine rarely holds them all.
 */
async function packTrainersOnly(trainerIds: readonly string[]): Promise<void> {
  const manifestPath = join(BUNDLE_DIR, "sprites-manifest.json");
  const manifest = JSON.parse(readFileSync(manifestPath, "utf-8")) as SpriteManifest;
  for (const trainerId of trainerIds) {
    const file = new SpriteFile();
    await packTrainer(trainerId, () => file, manifest.atlas, manifest.offsets);
    const { bytes, json } = file.finish();
    const key = `${TRAINER_SPRITE_ID_PREFIX}${trainerId}`;
    writeFileSync(join(BUNDLE_DIR, `sprites-${key}.bin`), bytes);
    manifest.files[key] = { json, hash: contentHash(bytes) };
  }
  writeFileSync(manifestPath, JSON.stringify(manifest));
  console.log(`Packed ${trainerIds.length} trainers, the rest of the bundle untouched.`);
}

async function main(): Promise<void> {
  const config = loadConfig();
  const spritesRoot = join(ROOT_DIR, config.outputDir);
  const itemIconsSourceDir = join(ROOT_DIR, config.itemIconsDir);
  if (!existsSync(spritesRoot)) {
    throw new Error(
      `No sprite sources at ${spritesRoot} — run extract-sprites first (sources live in assets-src/ since plan 237).`,
    );
  }

  const names = resolvePackOrder(config, spritesRoot);
  if (names.length === 0) {
    throw new Error(`No sprite folders found under ${spritesRoot} — run extract-sprites first.`);
  }

  const numberByName = new Map(
    config.pokedexEntries.map((entry) => [entry.name, Number(entry.number)]),
  );
  const spriteFiles = new Map<string, SpriteFile>();
  const fileFor = (key: string): SpriteFile => {
    let file = spriteFiles.get(key);
    if (!file) {
      file = new SpriteFile();
      spriteFiles.set(key, file);
    }
    return file;
  };
  const atlas: SpriteManifest["atlas"] = {};
  const offsets: SpriteManifest["offsets"] = {};
  const portraits: SpriteManifest["portraits"] = {};
  const portraitComposites: sharp.OverlayOptions[] = [];
  let portraitIndex = 0;
  const packPortrait = (name: string): void => {
    const portraitPath = join(spritesRoot, name, "portrait-normal.png");
    if (!existsSync(portraitPath)) {
      return;
    }
    portraitComposites.push({
      input: portraitPath,
      left: (portraitIndex % PORTRAIT_COLS) * PORTRAIT_CELL,
      top: Math.floor(portraitIndex / PORTRAIT_COLS) * PORTRAIT_CELL,
    });
    portraits[name] = portraitIndex;
    portraitIndex += 1;
  };

  const webps: Buffer[] = [];
  for (let start = 0; start < names.length; start += ENCODE_BATCH) {
    const batch = names.slice(start, start + ENCODE_BATCH);
    webps.push(
      ...(await Promise.all(
        batch.map((name) => encodeWebp(readFileSync(join(spritesRoot, name, "atlas.png")))),
      )),
    );
  }

  for (const [index, name] of names.entries()) {
    const dir = join(spritesRoot, name);
    const webp = webps[index];
    if (!webp) {
      throw new Error(`WebP encoding missing for ${name}`);
    }
    // A folder missing from sprite-config has no number: it goes with the doll, always loaded.
    const fileKey = fileForNumber(numberByName.get(name) ?? 0);
    const file = fileFor(fileKey);
    atlas[name] = { file: fileKey, image: file.append(webp) };
    file.jsonById[name] = pruneAtlasJson(
      JSON.parse(readFileSync(join(dir, "atlas.json"), "utf-8")),
    );

    const rawOffsets = JSON.parse(readFileSync(join(dir, "offsets.json"), "utf-8")) as {
      footOffsetY?: number;
      headOffsetY?: number;
      shadowSize?: number;
      attackHeads?: SpriteOffsets["attackHeads"];
    };
    offsets[name] = {
      footOffsetY: rawOffsets.footOffsetY ?? 4,
      headOffsetY: rawOffsets.headOffsetY ?? 0,
      shadowSize: rawOffsets.shadowSize ?? 1,
      ...(rawOffsets.attackHeads ? { attackHeads: rawOffsets.attackHeads } : {}),
    };

    packPortrait(name);
  }
  // A form PMDCollab has only drawn the portrait of: the game shows its species' sprite meanwhile.
  for (const { name, form } of config.pokedexEntries) {
    if (form && !atlas[name]) {
      packPortrait(name);
    }
  }
  // A form PMDCollab draws without a portrait shows its species'.
  for (const { name, number, form } of config.pokedexEntries) {
    const species = config.pokedexEntries.find((entry) => entry.number === number && !entry.form);
    const speciesPortrait = species && portraits[species.name];
    if (form && atlas[name] && portraits[name] === undefined && speciesPortrait !== undefined) {
      portraits[name] = speciesPortrait;
    }
  }

  const trainerIds = drawnTrainerIds();
  for (const trainerId of trainerIds) {
    await packTrainer(trainerId, fileFor, atlas, offsets);
  }

  // item-icons.png — grid sheet of the held-item icons, indexed by HeldItemId.
  // Source PNGs (24×24) live gitignored under `assets-src/sprites/item-icons/`,
  // produced by `extract-item-icons.ts`. Packed here into one sheet so the runtime loads a
  // single image (mirror of portraits.webp).
  const itemIcons: SpriteManifest["itemIcons"] = {};
  const itemIconComposites: sharp.OverlayOptions[] = [];
  let itemIconIndex = 0;
  const missingItemIcons: string[] = [];
  for (const itemId of Object.values(HeldItemId)) {
    const iconPath = join(itemIconsSourceDir, `${itemId}.png`);
    if (!existsSync(iconPath)) {
      missingItemIcons.push(itemId);
      continue;
    }
    const col = itemIconIndex % ITEM_ICON_COLS;
    const row = Math.floor(itemIconIndex / ITEM_ICON_COLS);
    itemIconComposites.push({
      input: iconPath,
      left: col * ITEM_ICON_CELL,
      top: row * ITEM_ICON_CELL,
    });
    itemIcons[itemId] = itemIconIndex;
    itemIconIndex += 1;
  }
  if (missingItemIcons.length > 0) {
    throw new Error(
      `Missing ${missingItemIcons.length} item icon PNG(s) — run \`pnpm extract-item-icons\` first:\n  ${missingItemIcons.join(", ")}`,
    );
  }

  // sprites-<file>.bin: previous files removed first, so a file no species goes to any more
  // does not linger in `public/`.
  for (const stale of readdirSync(BUNDLE_DIR).filter((entry) => /^sprites.*\.bin$/.test(entry))) {
    rmSync(join(BUNDLE_DIR, stale));
  }
  const files: SpriteManifest["files"] = {};
  let largestBytes = 0;
  let totalBytes = 0;
  for (const key of [...spriteFiles.keys()].sort()) {
    const built = spriteFiles.get(key)?.finish();
    if (!built) {
      continue;
    }
    writeFileSync(join(BUNDLE_DIR, `sprites-${key}.bin`), built.bytes);
    files[key] = { json: built.json, hash: contentHash(built.bytes) };
    largestBytes = Math.max(largestBytes, built.bytes.length);
    totalBytes += built.bytes.length;
  }

  // item-icons.png — grid (cols × ceil(N/cols) cells of 24×24).
  const itemIconRows = Math.max(1, Math.ceil(itemIconIndex / ITEM_ICON_COLS));
  const itemIconSheet = await sharp({
    create: {
      width: ITEM_ICON_COLS * ITEM_ICON_CELL,
      height: itemIconRows * ITEM_ICON_CELL,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite(itemIconComposites)
    .png()
    .toBuffer();
  writeFileSync(join(BUNDLE_DIR, "item-icons.png"), itemIconSheet);

  // portraits.webp — grid sheet (cols × ceil(N/cols) cells of 40×40).
  const portraitRows = Math.max(1, Math.ceil(portraitIndex / PORTRAIT_COLS));
  const portraitSheet = await sharp({
    create: {
      width: PORTRAIT_COLS * PORTRAIT_CELL,
      height: portraitRows * PORTRAIT_CELL,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite(portraitComposites)
    .webp(WEBP_OPTIONS)
    .toBuffer();
  writeFileSync(join(BUNDLE_DIR, "portraits.webp"), portraitSheet);

  // sprites-manifest.json
  const manifest: SpriteManifest = {
    version: MANIFEST_VERSION,
    portraitGrid: { cols: PORTRAIT_COLS, cell: PORTRAIT_CELL, hash: contentHash(portraitSheet) },
    itemIconGrid: { cols: ITEM_ICON_COLS, cell: ITEM_ICON_CELL, hash: contentHash(itemIconSheet) },
    files,
    atlas,
    offsets,
    portraits,
    itemIcons,
  };
  writeFileSync(join(BUNDLE_DIR, "sprites-manifest.json"), JSON.stringify(manifest));

  const mb = (bytes: number): string => `${(bytes / 1_048_576).toFixed(1)} MB`;
  console.log(
    `Packed ${names.length} sprites + ${trainerIds.length} trainers → ${spriteFiles.size} files ` +
      `(${mb(totalBytes)}, the largest ${mb(largestBytes)}), ` +
      `${portraitIndex} portraits → portraits.webp (${PORTRAIT_COLS}×${portraitRows}), ` +
      `${itemIconIndex} item icons → item-icons.png (${ITEM_ICON_COLS}×${itemIconRows}), ` +
      `manifest v${MANIFEST_VERSION}.`,
  );
}

const trainersFlag = process.argv.indexOf("--trainers");
const run =
  trainersFlag < 0
    ? main
    : () => packTrainersOnly(process.argv[trainersFlag + 1]?.split(",") ?? drawnTrainerIds());

run().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
