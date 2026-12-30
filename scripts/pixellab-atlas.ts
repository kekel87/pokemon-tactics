/**
 * PixelLab character → trainer atlas (plan 346).
 *
 * Reads the unzipped download of a PixelLab character (`Idle/` standing and `Sitting/` seated, each
 * with `rotations/<direction>.png` and `animations/<clip>/<direction>/frame_NNN.png`) and writes
 * `assets-src/sprites/trainers/<id>/` in the format `pack-sprites` already reads. The clips drawn in
 * PixelLab carry two gestures each: see `GROUPED_CLIPS`.
 *
 * Usage: pnpm tsx scripts/pixellab-atlas.ts <folder> <id> [--out <folder>] [--like <folder>] [--partial]
 *   --like     character whose head and height the new one must match (Red)
 *   --partial  stand still in place of a missing clip instead of refusing (trials only)
 *
 */

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import sharp from "sharp";
import {
  closePinholes,
  cutBreathAndVexation,
  cutGestures,
  cutWalkAndFall,
  darkenPupils,
  GESTURE_IMPACT,
  paletteOf,
  removeEffects,
  replaceDamaged,
} from "./pixellab-cut.js";
import {
  boundsOf,
  createPicture,
  drawOn,
  headWidth,
  lowerTop,
  mirror,
  type Picture,
} from "./pixellab-frames.js";
import type { SpriteKilnAtlas } from "./trainer-atlas.js";

const CELL = 56;
const COLUMNS = 16;
/** Where the feet touch the ground in a cell, as in the SpriteKiln atlases. */
const GROUND = { x: 28, y: 42 };
const SHADOW = { left: 18, right: 38, top: 38, bottom: 45, colour: [11, 7, 18, 120] };

const DIRECTIONS = {
  s: { name: "south", mirrorOf: null },
  se: { name: "south-east", mirrorOf: null },
  e: { name: "east", mirrorOf: null },
  ne: { name: "north-east", mirrorOf: null },
  n: { name: "north", mirrorOf: null },
  nw: { name: "north-west", mirrorOf: "north-east" },
  w: { name: "west", mirrorOf: "east" },
  sw: { name: "south-west", mirrorOf: "south-east" },
} as const;

interface Clip {
  /** One duration for every frame, in milliseconds. */
  readonly duration: number;
  /** The last frame stays longer: a fall, raised arms. */
  readonly lastDuration?: number;
  /** The game's name for the moment the gesture acts, and its frame. */
  readonly event?: { readonly name: string; readonly frame: number };
}

const DRAWN_CLIPS: Readonly<Record<string, Clip>> = {
  idle: { duration: 170 },
  // What the game plays on a trainer when one of their Pokémon faints.
  hurt: { duration: 110 },
  walk: { duration: 100 },
  throw: { duration: 100, event: { name: "release", frame: GESTURE_IMPACT } },
  command: { duration: 110, event: { name: "order", frame: GESTURE_IMPACT } },
  item: { duration: 120, event: { name: "use", frame: GESTURE_IMPACT } },
  celebrate: { duration: 110, lastDuration: 700 },
  faint: { duration: 110, lastDuration: 700 },
  sitcheer: { duration: 110, lastDuration: 700 },
};

const HOP_HEIGHTS = [0, 0, 3, 6, 6, 3, 0, 0];
/** Seated in the stands, too many and too small for a drawn breath: the head sinks, then the chest. */
const SEATED_BREATH = { head: 0.56, chest: 0.75, rest: 900, out: 700, step: 160 };

const MAX_HEAD_GAP = 2;

/** The clips drawn in PixelLab, and the gestures cut out of them. */
const GROUPED_CLIPS = {
  "throw-command": ["throw", "command"],
  "item-celebrate": ["item", "celebrate"],
  "marche-chute": ["walk", "faint"],
  "attente-depit": ["idle", "hurt"],
} as const;

/** Clips that hold a single gesture, under the game's own name. */
const LONE_CLIPS = [
  ["Idle", "walk"],
  ["Idle", "faint"],
  ["Sitting", "sitcheer"],
] as const;

/** What the measures cannot tell, seen by eye on the contact sheets, by `<clip>/<direction>`. */
interface Retouches {
  /** Last frame of the first gesture. */
  readonly cut?: Readonly<Record<string, number>>;
  /** Frames spoilt by an effect in the character's own colours. */
  readonly skip?: Readonly<Record<string, readonly number[]>>;
  /** The pupils were drawn too pale to be seen. */
  readonly darkPupils?: boolean;
}

const RETOUCHES: Readonly<Record<string, Retouches>> = JSON.parse(
  readFileSync(new URL("./pixellab/dresseurs.json", import.meta.url), "utf8"),
);

interface Pose {
  readonly picture: Picture;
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

async function readClip(folder: string): Promise<Picture[]> {
  if (!existsSync(folder)) {
    return [];
  }
  const names = readdirSync(folder).filter((name) => name.endsWith(".png"));
  return Promise.all(names.sort().map((name) => readPicture(join(folder, name))));
}

/** Every gesture of a character seen from one drawn direction, cleaned, cut and resampled. */
async function readGestures(
  folder: string,
  direction: string,
  palette: ReturnType<typeof paletteOf>,
  retouches: Retouches,
  warn: (message: string) => void,
): Promise<Record<string, Picture[]>> {
  const gestures: Record<string, Picture[]> = {};
  const read = async (pose: string, clip: string): Promise<Picture[]> => {
    const drawn = await readClip(join(folder, pose, "animations", clip, direction));
    const { frames, replaced } = replaceDamaged(
      drawn.map((picture) => closePinholes(removeEffects(picture, palette))),
      retouches.skip?.[`${clip}/${direction}`],
    );
    if (replaced.length > 0) {
      warn(`${clip} ${direction} : images ${replaced.join(", ")} remplacées`);
    }
    return retouches.darkPupils ? frames.map(darkenPupils) : frames;
  };
  for (const [clip, [first, second]] of Object.entries(GROUPED_CLIPS)) {
    const frames = await read("Idle", clip);
    if (frames.length === 0) {
      continue;
    }
    const pick = (indices: readonly number[]): Picture[] =>
      indices.flatMap((index) => frames[index] ?? []);
    if (clip === "marche-chute") {
      const { walk, fall } = cutWalkAndFall(frames);
      gestures[first] = pick(walk);
      gestures[second] = pick(fall);
    } else if (clip === "attente-depit") {
      const { breath, vexation } = cutBreathAndVexation(frames);
      gestures[first] = pick(breath);
      gestures[second] = pick(vexation);
    } else {
      const cut = cutGestures(frames, retouches.cut?.[`${clip}/${direction}`]);
      gestures[first] = pick(cut.first);
      gestures[second] = pick(cut.second);
    }
  }
  for (const [pose, clip] of LONE_CLIPS) {
    const frames = await read(pose, clip);
    if (frames.length > 0) {
      gestures[clip] = frames;
    }
  }
  return gestures;
}

function hold(picture: Picture, duration: number): Pose {
  return { picture, lift: 0, duration };
}

function breatheSeated(picture: Picture): Pose[] {
  const { head, chest, rest, out, step } = SEATED_BREATH;
  const headDown = lowerTop(picture, head);
  return [
    hold(picture, rest),
    hold(headDown, step),
    hold(lowerTop(picture, chest), out),
    hold(headDown, step),
  ];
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
  const retouches = RETOUCHES[id] ?? {};
  const errors: string[] = [];
  const warnings: string[] = [];
  const cells: { name: string; pose: Pose; footOffset: number }[] = [];
  const events: Record<string, Record<string, string[]>> = {};

  const stills = await Promise.all(
    ["Idle", "Sitting"].map((pose) => readClip(join(folder, pose, "rotations"))),
  );
  const palette = paletteOf(stills.flat());
  // Champions never sit in the stands: they are drawn standing only.
  const isSeatable = existsSync(join(folder, "Sitting/animations/sitcheer"));

  for (const [suffix, direction] of Object.entries(DIRECTIONS)) {
    const side = direction.mirrorOf ?? direction.name;
    const turn = direction.mirrorOf ? mirror : (picture: Picture) => picture;
    const readStill = async (pose: string): Promise<Picture> => {
      const still = await readPicture(join(folder, pose, "rotations", `${side}.png`));
      return turn(retouches.darkPupils ? darkenPupils(still) : still);
    };
    const standing = await readStill("Idle");
    const bounds = boundsOf(standing);
    if (!bounds) {
      throw new Error(`Empty rotation: ${side}`);
    }
    // PixelLab grows an animation's canvas around its centre: the feet are placed from there.
    const footOffset = bounds.bottom - standing.height / 2;

    if (values.like) {
      const model = await readPicture(join(values.like, "Idle/rotations", `${side}.png`));
      const gap = headWidth(standing) - headWidth(model);
      if (Math.abs(gap) > MAX_HEAD_GAP) {
        warnings.push(`${side} : tête de ${gap > 0 ? "+" : ""}${gap} px contre le modèle`);
      }
    }

    const poses: Record<string, Pose[]> = {
      hop: HOP_HEIGHTS.map((lift) => ({ ...hold(standing, 90), lift })),
    };
    if (isSeatable) {
      poses.sit = breatheSeated(await readStill("Sitting"));
    }

    const gestures = await readGestures(folder, side, palette, retouches, (message) => {
      if (!direction.mirrorOf) {
        warnings.push(message);
      }
    });
    for (const [clip, timing] of Object.entries(DRAWN_CLIPS)) {
      if (clip === "sitcheer" && !isSeatable) {
        continue;
      }
      const drawn = gestures[clip];
      if (!drawn) {
        (values.partial ? warnings : errors).push(`${clip} ${side} : absent`);
      }
      const pictures = drawn ?? [standing];
      poses[clip] = pictures.map((picture, index) =>
        hold(
          turn(picture),
          index === pictures.length - 1
            ? (timing.lastDuration ?? timing.duration)
            : timing.duration,
        ),
      );
      if (timing.event) {
        events[clip] = { [timing.event.frame]: [timing.event.name] };
      }
    }

    for (const [clip, list] of Object.entries(poses)) {
      list.forEach((pose, index) => {
        cells.push({ name: `${clip}_${suffix}_${index}`, pose, footOffset });
      });
    }
  }

  const drawn: Picture[] = [];
  /** Frames that look the same (a breath played back) share one cell of the sheet. */
  const cellByContent = new Map<string, number>();
  const shadow = shadowCell();
  const frames: SpriteKilnAtlas["frames"] = {};
  for (const { name, pose, footOffset } of cells) {
    if (!boundsOf(pose.picture)) {
      errors.push(`${name} : image vide`);
    }
    const cell: Picture = { width: CELL, height: CELL, data: shadow.data.slice() };
    const left = Math.round(GROUND.x - pose.picture.width / 2);
    const top = Math.round(GROUND.y - footOffset - pose.picture.height / 2) - pose.lift;
    const lost = drawOn(cell, pose.picture, left, top);
    if (lost > 0) {
      errors.push(`${name} : ${lost} pixels hors du cadre`);
    }
    const content = Buffer.from(cell.data).toString("base64");
    const index = cellByContent.get(content) ?? drawn.push(cell) - 1;
    cellByContent.set(content, index);
    const x = (index % COLUMNS) * CELL;
    const y = Math.floor(index / COLUMNS) * CELL;
    frames[name] = {
      frame: { x, y, w: CELL, h: CELL },
      rotated: false,
      trimmed: false,
      spriteSourceSize: { x: 0, y: 0, w: CELL, h: CELL },
      sourceSize: { w: CELL, h: CELL },
      duration: pose.duration,
    };
  }
  const sheet = createPicture(COLUMNS * CELL, Math.ceil(drawn.length / COLUMNS) * CELL);
  drawn.forEach((cell, index) => {
    drawOn(sheet, cell, (index % COLUMNS) * CELL, Math.floor(index / COLUMNS) * CELL);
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
  console.log(
    `${id} : ${cells.length} images (${drawn.length} différentes), ${warnings.length} à regarder → ${out}`,
  );
}

await main();
