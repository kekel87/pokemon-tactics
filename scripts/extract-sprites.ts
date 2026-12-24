/**
 * PMDCollab Sprite Extraction Script
 *
 * Downloads sprites from PMDCollab/SpriteCollab repository,
 * parses AnimData.xml, and generates Phaser texture atlases + portraits.
 *
 * Usage: npx tsx scripts/extract-sprites.ts
 */

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { XMLParser } from "fast-xml-parser";
import sharp from "sharp";

interface SpriteConfig {
  pokedexEntries: PokedexEntry[];
  animations: string[];
  portraits: string[];
  directions: string[];
  baseUrl: string;
  outputDir: string;
}

interface PokedexEntry {
  number: string;
  name: string;
  form?: string;
  /** The sprite is only half drawn (no hurt or no attack yet): the portrait alone is taken. */
  portraitOnly?: boolean;
}

interface ParsedAnimation {
  name: string;
  index: number;
  frameWidth: number;
  frameHeight: number;
  durations: number[];
  rushFrame?: number;
  hitFrame?: number;
  returnFrame?: number;
  /** CopyOf alias: name of the animation whose PNG sheet actually exists. */
  sourceName?: string;
}

interface AtlasFrame {
  frame: { x: number; y: number; w: number; h: number };
  rotated: false;
  trimmed: false;
  spriteSourceSize: { x: 0; y: 0; w: number; h: number };
  sourceSize: { w: number; h: number };
}

interface AtlasMetadata {
  animations: Record<
    string,
    {
      frameWidth: number;
      frameHeight: number;
      durations: number[];
      rushFrame?: number;
      hitFrame?: number;
      returnFrame?: number;
    }
  >;
}

/** A pixel of an animation frame, from its top-left corner. */
type FramePoint = [number, number];

interface SpriteOffsets {
  footOffsetY: number;
  headOffsetY: number;
  bodyOffsetY: number;
  idleFrameHeight: number;
  shadowSize: number;
  /** Where the head is on each attack animation's hit frame, per direction (plan 234). */
  attackHeads?: Record<string, Record<string, FramePoint>>;
}

/** Attack animations whose move effect leaves from the head (a breath, a shot). */
const LAUNCH_ANIMATIONS = ["Attack", "Shoot", "Charge"];

const ALL_DIRECTION_NAMES: string[] = [
  "South",
  "SouthEast",
  "East",
  "NorthEast",
  "North",
  "NorthWest",
  "West",
  "SouthWest",
];

const ROOT_DIR: string = resolve(import.meta.dirname, "..");

async function fetchBuffer(url: string): Promise<Buffer> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
  }
  return Buffer.from(await response.arrayBuffer());
}

async function fetchText(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
  }
  return response.text();
}

function parseAnimData(xmlContent: string): ParsedAnimation[] {
  const parser = new XMLParser({
    ignoreAttributes: false,
    isArray: (name: string): boolean => name === "Duration" || name === "Anim",
  });
  const parsed = parser.parse(xmlContent);
  const anims = parsed.AnimData.Anims.Anim;

  const animMap = new Map<string, ParsedAnimation>();

  for (const anim of anims) {
    if (anim.CopyOf !== undefined) {
      continue;
    }

    const durations = anim.Durations?.Duration ?? [];
    const durationArray = Array.isArray(durations) ? durations : [durations];

    animMap.set(anim.Name, {
      name: anim.Name,
      index: anim.Index,
      frameWidth: anim.FrameWidth,
      frameHeight: anim.FrameHeight,
      durations: durationArray.map(Number),
      rushFrame: anim.RushFrame,
      hitFrame: anim.HitFrame,
      returnFrame: anim.ReturnFrame,
    });
  }

  // Resolve CopyOf references — some animations are aliases of others in AnimData.xml
  for (const anim of anims) {
    if (anim.CopyOf !== undefined && !animMap.has(anim.Name)) {
      const source = animMap.get(anim.CopyOf);
      if (source) {
        // The alias has no PNG sheet of its own — remember whose sheet to fetch.
        animMap.set(anim.Name, {
          ...source,
          name: anim.Name,
          index: anim.Index,
          sourceName: source.sourceName ?? source.name,
        });
      }
    }
  }

  return [...animMap.values()];
}

/**
 * PMDCollab spritesheets layout: columns = frames, rows = 8 directions.
 * Each cell is FrameWidth × FrameHeight pixels.
 */
async function extractFrames(
  sheetBuffer: Buffer,
  animation: ParsedAnimation,
  directionIndices: number[],
): Promise<{ direction: number; frameIndex: number; buffer: Buffer }[]> {
  const frameCount = animation.durations.length;
  const frames: { direction: number; frameIndex: number; buffer: Buffer }[] = [];

  const metadata = await sharp(sheetBuffer).metadata();
  const sheetWidth = metadata.width ?? 0;
  const sheetHeight = metadata.height ?? 0;

  for (const dirIndex of directionIndices) {
    for (let frameIdx = 0; frameIdx < frameCount; frameIdx++) {
      const x = frameIdx * animation.frameWidth;
      const y = dirIndex * animation.frameHeight;

      if (x + animation.frameWidth > sheetWidth || y + animation.frameHeight > sheetHeight) {
        continue;
      }

      const frameBuffer = await sharp(sheetBuffer)
        .extract({
          left: x,
          top: y,
          width: animation.frameWidth,
          height: animation.frameHeight,
        })
        .png()
        .toBuffer();

      frames.push({ direction: dirIndex, frameIndex: frameIdx, buffer: frameBuffer });
    }
  }

  return frames;
}

interface PackedFrame {
  key: string;
  buffer: Buffer;
  width: number;
  height: number;
  x: number;
  y: number;
}

function packFrames(allFrames: { key: string; buffer: Buffer; width: number; height: number }[]): {
  packed: PackedFrame[];
  atlasWidth: number;
  atlasHeight: number;
} {
  const sorted = [...allFrames].sort((a, b) => b.height - a.height || b.width - a.width);

  const maxWidth = 2048;
  const packed: PackedFrame[] = [];
  let currentX = 0;
  let currentY = 0;
  let rowHeight = 0;
  let atlasWidth = 0;

  for (const frame of sorted) {
    if (currentX + frame.width > maxWidth) {
      currentY += rowHeight;
      currentX = 0;
      rowHeight = 0;
    }

    packed.push({
      ...frame,
      x: currentX,
      y: currentY,
    });

    atlasWidth = Math.max(atlasWidth, currentX + frame.width);
    rowHeight = Math.max(rowHeight, frame.height);
    currentX += frame.width;
  }

  const atlasHeight = currentY + rowHeight;
  return { packed, atlasWidth, atlasHeight };
}

async function compositeAtlas(
  packed: PackedFrame[],
  width: number,
  height: number,
): Promise<Buffer> {
  const composites = packed.map((frame) => ({
    input: frame.buffer,
    left: frame.x,
    top: frame.y,
  }));

  return sharp({
    create: {
      width,
      height,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite(composites)
    .png()
    .toBuffer();
}

function buildAtlasJson(
  packed: PackedFrame[],
  atlasWidth: number,
  atlasHeight: number,
  animations: ParsedAnimation[],
  directionNames: string[],
): { atlas: Record<string, unknown>; metadata: AtlasMetadata } {
  const frames: Record<string, AtlasFrame> = {};

  for (const frame of packed) {
    frames[frame.key] = {
      frame: { x: frame.x, y: frame.y, w: frame.width, h: frame.height },
      rotated: false,
      trimmed: false,
      spriteSourceSize: { x: 0, y: 0, w: frame.width, h: frame.height },
      sourceSize: { w: frame.width, h: frame.height },
    };
  }

  const animationMetadata: AtlasMetadata["animations"] = {};
  for (const anim of animations) {
    animationMetadata[anim.name] = {
      frameWidth: anim.frameWidth,
      frameHeight: anim.frameHeight,
      durations: anim.durations,
      ...(anim.rushFrame !== undefined && { rushFrame: anim.rushFrame }),
      ...(anim.hitFrame !== undefined && { hitFrame: anim.hitFrame }),
      ...(anim.returnFrame !== undefined && { returnFrame: anim.returnFrame }),
    };
  }

  const atlas = {
    frames,
    meta: {
      app: "pokemon-tactics/extract-sprites",
      version: "1.0",
      image: "atlas.png",
      format: "RGBA8888",
      size: { w: atlasWidth, h: atlasHeight },
      scale: "1",
      animations: animationMetadata,
      directions: directionNames,
    },
  };

  return { atlas, metadata: { animations: animationMetadata } };
}

function parseShadowSize(xmlContent: string): number {
  const match = xmlContent.match(/<ShadowSize>(\d+)<\/ShadowSize>/);
  return match ? Number(match[1]) : 1;
}

async function parseOffsetsFromSheet(
  sheetBuffer: Buffer,
  frameWidth: number,
  frameHeight: number,
  directionIndex: number,
): Promise<{ headOffsetY: number; bodyOffsetY: number }> {
  const centerY = Math.floor(frameHeight / 2);

  const { data, info } = await sharp(sheetBuffer)
    .extract({
      left: 0,
      top: directionIndex * frameHeight,
      width: frameWidth,
      height: frameHeight,
    })
    .raw()
    .ensureAlpha()
    .toBuffer({ resolveWithObject: true });

  let headY = centerY;
  let bodyY = centerY;
  let foundHead = false;
  let foundBody = false;

  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      const idx = (y * info.width + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const a = data[idx + 3];
      if (a === 0) {
        continue;
      }

      // BLACK pixel = head position
      if (!foundHead && r < 30 && g < 30 && b < 30 && a >= 250) {
        headY = y;
        foundHead = true;
      }
      // GREEN pixel = body center
      if (!foundBody && g >= 200 && r < 100 && b < 100 && a >= 250) {
        bodyY = y;
        foundBody = true;
      }
    }
  }

  return {
    headOffsetY: headY - centerY,
    bodyOffsetY: bodyY - centerY,
  };
}

/** The first pixel of `sheet` matching `isMarker` inside one frame cell, from the cell's top-left. */
async function findMarker(
  sheet: Buffer,
  cell: { left: number; top: number; width: number; height: number },
  isMarker: (r: number, g: number, b: number) => boolean,
): Promise<FramePoint | null> {
  const { data, info } = await sharp(sheet).extract(cell).raw().ensureAlpha().toBuffer({
    resolveWithObject: true,
  });
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      const index = (y * info.width + x) * 4;
      const [r = 0, g = 0, b = 0, a = 0] = data.subarray(index, index + 4);
      if (a >= 250 && isMarker(r, g, b)) {
        return [x, y];
      }
    }
  }
  return null;
}

/**
 * The head on each attack animation's hit frame, per direction (plan 234): PMDCollab's
 * `<Anim>-Offsets.png` marks it with a black pixel, frame by frame — the move effect leaves from it.
 */
async function parseAttackHeads(
  spriteBaseUrl: string,
  animations: readonly ParsedAnimation[],
  directions: readonly string[],
): Promise<Record<string, Record<string, FramePoint>>> {
  const heads: Record<string, Record<string, FramePoint>> = {};
  for (const animation of animations) {
    const { hitFrame } = animation;
    if (!LAUNCH_ANIMATIONS.includes(animation.name) || hitFrame === undefined) {
      continue;
    }
    let sheet: Buffer;
    try {
      sheet = await fetchBuffer(
        `${spriteBaseUrl}/${animation.sourceName ?? animation.name}-Offsets.png`,
      );
    } catch {
      continue;
    }
    const byDirection: Record<string, FramePoint> = {};
    for (const direction of directions) {
      const head = await findMarker(
        sheet,
        {
          left: hitFrame * animation.frameWidth,
          top: ALL_DIRECTION_NAMES.indexOf(direction) * animation.frameHeight,
          width: animation.frameWidth,
          height: animation.frameHeight,
        },
        (r, g, b) => r < 30 && g < 30 && b < 30,
      ).catch(() => null);
      if (head) {
        byDirection[direction] = head;
      }
    }
    heads[animation.name] = byDirection;
  }
  return heads;
}

async function downloadPortrait(
  baseUrl: string,
  pokedexNumber: string,
  emotion: string,
): Promise<Buffer> {
  const url = `${baseUrl}/portrait/${pokedexNumber}/${emotion}.png`;
  return fetchBuffer(url);
}

/** The portraits come first: PMDCollab may draw a form's portrait long before its sprite. */
async function extractPortraits(entry: PokedexEntry, config: SpriteConfig): Promise<void> {
  const portraitPath = entry.form ? `${entry.number}/${entry.form}` : entry.number;
  const outputPath = join(ROOT_DIR, config.outputDir, entry.name);
  for (const emotion of config.portraits) {
    try {
      const buffer = await downloadPortrait(config.baseUrl, portraitPath, emotion);
      mkdirSync(outputPath, { recursive: true });
      writeFileSync(join(outputPath, `portrait-${emotion.toLowerCase()}.png`), buffer);
    } catch {
      // Portrait not available for this emotion
    }
  }
}

async function extractPokemon(entry: PokedexEntry, config: SpriteConfig): Promise<void> {
  const spritePath = entry.form ? `${entry.number}/${entry.form}` : entry.number;
  const spriteBaseUrl = `${config.baseUrl}/sprite/${spritePath}`;
  const outputPath = join(ROOT_DIR, config.outputDir, entry.name);
  await extractPortraits(entry, config);
  if (entry.portraitOnly === true) {
    return;
  }
  const animDataXml = await fetchText(`${spriteBaseUrl}/AnimData.xml`);
  const allAnimations = parseAnimData(animDataXml);

  const requestedAnimations = allAnimations.filter((anim) => config.animations.includes(anim.name));

  const missing = config.animations.filter(
    (name) => !requestedAnimations.some((a) => a.name === name),
  );
  if (missing.length > 0) {
    // Silently skip missing animations — not all Pokemon have all animation types
  }

  const directionIndices = config.directions.map((dir) => {
    const index = ALL_DIRECTION_NAMES.indexOf(dir);
    if (index === -1) {
      throw new Error(`Unknown direction: ${dir}`);
    }
    return index;
  });

  const allFrames: { key: string; buffer: Buffer; width: number; height: number }[] = [];
  const extractedAnimations: ParsedAnimation[] = [];

  for (const animation of requestedAnimations) {
    try {
      const sheetBuffer = await fetchBuffer(
        `${spriteBaseUrl}/${animation.sourceName ?? animation.name}-Anim.png`,
      );

      const frames = await extractFrames(sheetBuffer, animation, directionIndices);

      for (const frame of frames) {
        const dirName = config.directions[directionIndices.indexOf(frame.direction)];
        const key = `${animation.name}-${dirName}-${frame.frameIndex}`;
        allFrames.push({
          key,
          buffer: frame.buffer,
          width: animation.frameWidth,
          height: animation.frameHeight,
        });
      }
      extractedAnimations.push(animation);
    } catch (error) {
      const _message = error instanceof Error ? error.message : String(error);
    }
  }
  const { packed, atlasWidth, atlasHeight } = packFrames(allFrames);
  const atlasBuffer = await compositeAtlas(packed, atlasWidth, atlasHeight);
  const { atlas } = buildAtlasJson(
    packed,
    atlasWidth,
    atlasHeight,
    extractedAnimations,
    config.directions,
  );
  const idleAnim = requestedAnimations.find((a) => a.name === "Idle");
  const shadowSize = parseShadowSize(animDataXml);
  const footOffsetY = 4; // PMDCollab convention: WHITE pixel always at centerY + 4

  const idleFrameHeight = idleAnim?.frameHeight ?? 40;
  let spriteOffsets: SpriteOffsets = {
    footOffsetY,
    headOffsetY: -Math.floor(idleFrameHeight / 2),
    bodyOffsetY: -Math.floor(idleFrameHeight / 4),
    idleFrameHeight,
    shadowSize,
  };

  if (idleAnim) {
    const southWestIndex = ALL_DIRECTION_NAMES.indexOf("SouthWest");
    try {
      const offsetsSheet = await fetchBuffer(`${spriteBaseUrl}/Idle-Offsets.png`);
      const offsets = await parseOffsetsFromSheet(
        offsetsSheet,
        idleAnim.frameWidth,
        idleAnim.frameHeight,
        southWestIndex,
      );
      spriteOffsets = { ...spriteOffsets, ...offsets, idleFrameHeight };
    } catch {
      // Offsets sheet not available for all Pokemon
    }
  }
  spriteOffsets.attackHeads = await parseAttackHeads(
    spriteBaseUrl,
    requestedAnimations,
    config.directions,
  );
  let credits = "";
  try {
    credits = await fetchText(`${spriteBaseUrl}/credits.txt`);
  } catch {
    // Credits file not available
  }

  mkdirSync(outputPath, { recursive: true });

  writeFileSync(join(outputPath, "atlas.png"), atlasBuffer);
  writeFileSync(join(outputPath, "atlas.json"), JSON.stringify(atlas, null, 2));

  if (credits) {
    writeFileSync(join(outputPath, "credits.txt"), credits);
  }

  writeFileSync(join(outputPath, "offsets.json"), JSON.stringify(spriteOffsets, null, 2));
}

/** Rewrite only the attack heads of an already extracted Pokémon's offsets.json. */
async function refreshAttackHeads(entry: PokedexEntry, config: SpriteConfig): Promise<void> {
  const spritePath = entry.form ? `${entry.number}/${entry.form}` : entry.number;
  const spriteBaseUrl = `${config.baseUrl}/sprite/${spritePath}`;
  const offsetsPath = join(ROOT_DIR, config.outputDir, entry.name, "offsets.json");
  const offsets: SpriteOffsets = JSON.parse(readFileSync(offsetsPath, "utf-8"));
  const animations = parseAnimData(await fetchText(`${spriteBaseUrl}/AnimData.xml`));
  offsets.attackHeads = await parseAttackHeads(spriteBaseUrl, animations, config.directions);
  writeFileSync(offsetsPath, JSON.stringify(offsets, null, 2));
}

async function main(): Promise<void> {
  const configPath = join(ROOT_DIR, "scripts/sprite-config.json");
  const config: SpriteConfig = JSON.parse(readFileSync(configPath, "utf-8"));

  // Optional CLI filter: `pnpm extract-sprites beedrill pikachu` re-extracts only those.
  // `--attack-heads-only` refreshes just the attack heads in each offsets.json, sprites untouched.
  const flags = process.argv.slice(2).filter((arg) => arg.startsWith("--"));
  const onlyNames = new Set(process.argv.slice(2).filter((arg) => !arg.startsWith("--")));
  const entries =
    onlyNames.size > 0
      ? config.pokedexEntries.filter((entry) => onlyNames.has(entry.name))
      : config.pokedexEntries;

  // A species PMDCollab does not publish yet must not stop the batch: list it and go on.
  const failures: string[] = [];
  for (const entry of entries) {
    try {
      await (flags.includes("--attack-heads-only")
        ? refreshAttackHeads(entry, config)
        : extractPokemon(entry, config));
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      failures.push(entry.name);
      console.error(`✗ ${entry.name} (${entry.number}): ${reason}`);
    }
  }
  if (failures.length > 0) {
    console.error(`\n${failures.length} not extracted: ${failures.join(" ")}`);
    process.exitCode = 1;
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
