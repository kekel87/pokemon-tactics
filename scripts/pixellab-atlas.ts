/**
 * PixelLab character → trainer atlas (plan 346).
 *
 * Reads the unzipped download of a PixelLab character (`rotations/<direction>.png`,
 * `animations/<clip>/<direction>/frame_NNN.png`) and writes `assets-src/sprites/trainers/<id>/`
 * in the format `pack-sprites` already reads. Name the animations in PixelLab as the clips below.
 *
 * Usage: pnpm tsx scripts/pixellab-atlas.ts <folder> <id> [--out <folder>] [--like <folder>] [--partial]
 *   --like     character whose head and height the new one must match (Red)
 *   --partial  stand still in place of a missing clip instead of refusing (trials only)
 *
 * A `recipe.json` in the folder may override a clip: `{ "throw": { "frames": [0, 2, 4], "impact": 2 } }`.
 */

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import sharp from "sharp";
import {
  boundsOf,
  breatheOut,
  createPicture,
  drawOn,
  foreignColourShare,
  headWidth,
  mirror,
  type Picture,
} from "./pixellab-frames.js";
import type { SpriteKilnAtlas } from "./trainer-atlas.js";

const CELL = 56;
/** Where the feet touch the ground in a cell, as in the SpriteKiln atlases. */
const GROUND = { x: 28, y: 42 };
const SHADOW = { left: 18, right: 38, top: 38, bottom: 45, colour: [11, 7, 18, 120] };

const DIRECTIONS = {
  s: { name: "south", mirrorOf: null, forward: 0 },
  se: { name: "south-east", mirrorOf: null, forward: 1 },
  e: { name: "east", mirrorOf: null, forward: 1 },
  ne: { name: "north-east", mirrorOf: null, forward: 1 },
  n: { name: "north", mirrorOf: null, forward: 0 },
  nw: { name: "north-west", mirrorOf: "north-east", forward: -1 },
  w: { name: "west", mirrorOf: "east", forward: -1 },
  sw: { name: "south-west", mirrorOf: "south-east", forward: -1 },
} as const;

interface Clip {
  /** One duration for every frame, in milliseconds. */
  readonly duration: number;
  /** The last frame stays longer: a fall, raised arms. */
  readonly lastDuration?: number;
  /** The game's name for the moment the gesture acts, and when it falls (0 to 1). */
  readonly event?: { readonly name: string; readonly at: number };
}

const DRAWN_CLIPS: Readonly<Record<string, Clip>> = {
  walk: { duration: 100 },
  throw: { duration: 100, event: { name: "release", at: 0.55 } },
  command: { duration: 110, event: { name: "order", at: 0.5 } },
  item: { duration: 120, event: { name: "use", at: 0.6 } },
  celebrate: { duration: 110, lastDuration: 700 },
  faint: { duration: 110, lastDuration: 700 },
  sitcheer: { duration: 110, lastDuration: 700 },
};

const BREATH_DURATION = 900;
const HOP_HEIGHTS = [0, 0, 3, 6, 6, 3, 0, 0];
const HURT_STEPS = [2, 2, 1, 0];

const MAX_HEAD_GAP = 2;
const MAX_FOREIGN_COLOURS = 0.08;

interface Recipe {
  readonly frames?: readonly number[];
  readonly durations?: readonly number[];
  readonly impact?: number;
}

interface Pose {
  readonly picture: Picture;
  readonly shiftX: number;
  readonly lift: number;
  readonly duration: number;
}

async function readPicture(path: string): Promise<Picture> {
  const { data, info } = await sharp(path)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { width: info.width, height: info.height, data: new Uint8Array(data) };
}

/** The frames of a clip seen from a direction, flipped from the opposite side when not drawn. */
async function readClip(
  folder: string,
  clip: string,
  direction: { name: string; mirrorOf: string | null },
): Promise<Picture[] | null> {
  const drawn = join(folder, "animations", clip, direction.name);
  const opposite = direction.mirrorOf && join(folder, "animations", clip, direction.mirrorOf);
  const source = existsSync(drawn) ? drawn : opposite;
  if (!source || !existsSync(source)) {
    return null;
  }
  const names = readdirSync(source).filter((name) => name.endsWith(".png"));
  const pictures = await Promise.all(names.sort().map((name) => readPicture(join(source, name))));
  return source === drawn ? pictures : pictures.map(mirror);
}

function hold(picture: Picture, duration: number): Pose {
  return { picture, shiftX: 0, lift: 0, duration };
}

function breathe(picture: Picture): Pose[] {
  return [hold(picture, BREATH_DURATION), hold(breatheOut(picture), BREATH_DURATION)];
}

function shadowCell(): Picture {
  const cell = createPicture(CELL, CELL);
  const radiusX = (SHADOW.right - SHADOW.left) / 2;
  const radiusY = (SHADOW.bottom - SHADOW.top) / 2;
  for (let y = SHADOW.top; y < SHADOW.bottom; y++) {
    for (let x = SHADOW.left; x < SHADOW.right; x++) {
      const across = (x + 0.5 - SHADOW.left - radiusX) / radiusX;
      const down = (y + 0.5 - SHADOW.top - radiusY) / radiusY;
      if (across * across + down * down <= 1) {
        cell.data.set(SHADOW.colour, (y * CELL + x) * 4);
      }
    }
  }
  return cell;
}

async function main(): Promise<void> {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      out: { type: "string" },
      like: { type: "string" },
      partial: { type: "boolean", default: false },
    },
  });
  const [folder, id] = positionals;
  if (!folder || !id) {
    throw new Error(
      "Usage: pixellab-atlas <folder> <id> [--out <folder>] [--like <folder>] [--partial]",
    );
  }
  const recipePath = join(folder, "recipe.json");
  const recipes: Record<string, Recipe> = existsSync(recipePath)
    ? JSON.parse(readFileSync(recipePath, "utf8"))
    : {};
  const errors: string[] = [];
  const warnings: string[] = [];
  const cells: { name: string; pose: Pose; footOffset: number }[] = [];
  const events: Record<string, Record<string, string[]>> = {};

  for (const [suffix, direction] of Object.entries(DIRECTIONS)) {
    const standing = await readPicture(join(folder, "rotations", `${direction.name}.png`));
    const bounds = boundsOf(standing);
    if (!bounds) {
      throw new Error(`Empty rotation: ${direction.name}`);
    }
    // PixelLab grows an animation's canvas around its centre: the feet are placed from there.
    const footOffset = bounds.bottom - standing.height / 2;

    if (values.like) {
      const model = await readPicture(join(values.like, "rotations", `${direction.name}.png`));
      const gap = headWidth(standing) - headWidth(model);
      if (Math.abs(gap) > MAX_HEAD_GAP) {
        warnings.push(
          `${direction.name} : tête de ${gap > 0 ? "+" : ""}${gap} px contre le modèle`,
        );
      }
    }

    const poses: Record<string, Pose[]> = {
      idle: breathe(standing),
      hop: HOP_HEIGHTS.map((lift) => ({ ...hold(standing, 90), lift })),
      hurt: HURT_STEPS.map((step) => ({
        ...hold(standing, 80),
        shiftX: -step * direction.forward,
      })),
    };

    for (const [clip, timing] of Object.entries(DRAWN_CLIPS)) {
      const recipe = recipes[clip];
      const drawn = await readClip(folder, clip, direction);
      if (!drawn) {
        (values.partial ? warnings : errors).push(`${clip} ${direction.name} : absent`);
      }
      const all = drawn ?? [standing];
      const kept = recipe?.frames ?? all.map((_, index) => index);
      const last = kept.length - 1;
      poses[clip] = kept.map((frame, index) => {
        const picture = all[frame];
        if (!picture) {
          throw new Error(`${clip} ${direction.name}: no frame ${frame}`);
        }
        if (foreignColourShare(picture, standing) > MAX_FOREIGN_COLOURS) {
          warnings.push(
            `${clip} ${direction.name} image ${frame} : couleurs étrangères au personnage`,
          );
        }
        const usual = index === last ? (timing.lastDuration ?? timing.duration) : timing.duration;
        return hold(picture, recipe?.durations?.[index] ?? usual);
      });
      if (timing.event) {
        const impact = recipe?.impact ?? Math.round(last * timing.event.at);
        events[clip] = { [impact]: [timing.event.name] };
      }
    }

    // Seated rest: the pose the character sits in once down, breathing.
    const sitting = await readClip(folder, "sit", direction);
    if (!sitting) {
      (values.partial ? warnings : errors).push(`sit ${direction.name} : absent`);
    }
    const seatedFrame = recipes.sit?.frames?.[0] ?? (sitting?.length ?? 1) - 1;
    poses.sit = breathe(sitting?.[seatedFrame] ?? standing);

    for (const [clip, list] of Object.entries(poses)) {
      list.forEach((pose, index) => {
        cells.push({ name: `${clip}_${suffix}_${index}`, pose, footOffset });
      });
    }
  }

  const columns = 16;
  const sheet = createPicture(columns * CELL, Math.ceil(cells.length / columns) * CELL);
  const shadow = shadowCell();
  const frames: SpriteKilnAtlas["frames"] = {};
  cells.forEach(({ name, pose, footOffset }, index) => {
    if (!boundsOf(pose.picture)) {
      errors.push(`${name} : image vide`);
    }
    const cell: Picture = { width: CELL, height: CELL, data: shadow.data.slice() };
    const left = Math.round(GROUND.x - pose.picture.width / 2) + pose.shiftX;
    const top = Math.round(GROUND.y - footOffset - pose.picture.height / 2) - pose.lift;
    const lost = drawOn(cell, pose.picture, left, top);
    if (lost > 0) {
      errors.push(`${name} : ${lost} pixels hors du cadre`);
    }
    const x = (index % columns) * CELL;
    const y = Math.floor(index / columns) * CELL;
    drawOn(sheet, cell, x, y);
    frames[name] = {
      frame: { x, y, w: CELL, h: CELL },
      rotated: false,
      trimmed: false,
      spriteSourceSize: { x: 0, y: 0, w: CELL, h: CELL },
      sourceSize: { w: CELL, h: CELL },
      duration: pose.duration,
    };
  });

  for (const line of warnings) {
    console.warn(`à regarder : ${line}`);
  }
  if (errors.length > 0) {
    throw new Error(`Atlas refusé :\n${errors.join("\n")}`);
  }

  const atlas: SpriteKilnAtlas = {
    frames,
    meta: { size: { w: sheet.width, h: sheet.height } },
    spritekiln: {
      animations: Object.fromEntries(
        Object.entries(events).map(([clip, moments]) => [
          clip,
          { directions: { s: { events: moments } } },
        ]),
      ),
    },
  };
  const out = values.out ?? join("assets-src/sprites/trainers", id);
  mkdirSync(out, { recursive: true });
  await sharp(sheet.data, { raw: { width: sheet.width, height: sheet.height, channels: 4 } })
    .png()
    .toFile(join(out, "atlas.png"));
  writeFileSync(join(out, "atlas.json"), JSON.stringify(atlas));
  console.log(`${id} : ${cells.length} images, ${warnings.length} à regarder → ${out}`);
}

await main();
