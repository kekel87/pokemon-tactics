/**
 * From PixelLab's grouped clips to the game's gestures (plan 346), free of any file access.
 *
 * A generation covers more frames than one gesture needs, so each drawn clip holds two gestures
 * (throw then order, item then celebration, walk then fall, breath then vexation). The AI does not switch at the same
 * frame in every direction: the cut is measured, then each gesture is resampled to a fixed count,
 * because the game times all directions on the South one.
 */

import { boundsOf, createPicture, type Picture } from "./pixellab-frames.js";

type Colour = readonly [number, number, number];

const CHANNELS = 4;
/** A hole this small inside the figure is a pixel the AI forgot, not a gap between arm and body. */
const PINHOLE_SIZE = 3;
/** Frames of a gesture once cut, and the one where it acts (ball released, order given). */
export const GESTURE_FRAMES = 8;
export const GESTURE_IMPACT = 4;
/** Where things happen in a clip, as shares of its length: clips are drawn in 12 or 16 frames. */
const CLIP_SHARES = {
  /** The rest pose between two gestures is looked for from here to there. */
  restFrom: 6 / 16,
  restTo: 10 / 16,
  /** A walk cycle is at least this long. */
  walk: 5 / 16,
  /** The breath is the first half of its clip, played there and back so that it loops. */
  breathEnd: 8 / 16,
} as const;
/** The breath always lasts as long, whatever the clip's length. */
const BREATH_STEPS = 8;
/** The head this much lower than at rest: the figure is falling. */
const FALL_DROP = 3;
/** Past this distance (RGB), a colour is an effect the AI added (flash, trail), not the character's. */
const EFFECT_COLOUR_DISTANCE = 30;
/** A pixel changed between two frames when its colours are further apart than this. */
const CHANGED_COLOUR_DISTANCE = 35;
/** A frame with this share of its smaller neighbour's pixels lost part of the body to an effect. */
const DAMAGED_SHARE = 0.8;
/** Rows under the top of the figure where the eyes are looked for. */
const EYE_ROWS = { from: 5, to: 13 };
const PUPIL: Colour = [33, 16, 43];

function colourAt(picture: Picture, pixel: number): Colour | null {
  const from = pixel * CHANNELS;
  const [red = 0, green = 0, blue = 0, alpha = 0] = picture.data.subarray(from, from + CHANNELS);
  return alpha > 0 ? [red, green, blue] : null;
}

function distance(a: Colour, b: Colour): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

function visibleCount(picture: Picture): number {
  let count = 0;
  for (let i = 3; i < picture.data.length; i += CHANNELS) {
    count += (picture.data[i] ?? 0) > 0 ? 1 : 0;
  }
  return count;
}

/** How many pixels differ between two frames of one clip. */
export function changedPixels(a: Picture, b: Picture): number {
  let changed = 0;
  for (let pixel = 0; pixel < a.width * a.height; pixel++) {
    const before = colourAt(a, pixel);
    const after = colourAt(b, pixel);
    if (before && after) {
      changed += distance(before, after) > CHANGED_COLOUR_DISTANCE ? 1 : 0;
    } else {
      changed += before || after ? 1 : 0;
    }
  }
  return changed;
}

/** Every colour the character wears, read from its still views. */
export function paletteOf(pictures: readonly Picture[]): Colour[] {
  const colours = new Map<string, Colour>();
  for (const picture of pictures) {
    for (let pixel = 0; pixel < picture.width * picture.height; pixel++) {
      const colour = colourAt(picture, pixel);
      if (colour) {
        colours.set(colour.join(), colour);
      }
    }
  }
  return [...colours.values()];
}

/** Groups of touching pixels among `pixels`, diagonals included when `diagonal`. */
function groupsOf(pixels: ReadonlySet<number>, width: number, diagonal: boolean): number[][] {
  const left = new Set(pixels);
  const groups: number[][] = [];
  for (const start of pixels) {
    if (!left.delete(start)) {
      continue;
    }
    const group = [start];
    for (const pixel of group) {
      for (const next of neighboursOf(pixel, width, diagonal)) {
        if (left.delete(next)) {
          group.push(next);
        }
      }
    }
    groups.push(group);
  }
  return groups;
}

function neighboursOf(pixel: number, width: number, diagonal: boolean): number[] {
  const x = pixel % width;
  const around: number[] = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const isCorner = dx !== 0 && dy !== 0;
      if ((dx === 0 && dy === 0) || (isCorner && !diagonal) || x + dx < 0 || x + dx >= width) {
        continue;
      }
      around.push(pixel + dy * width + dx);
    }
  }
  return around;
}

/**
 * Remove what the AI added around the figure: colours the character does not wear, then every part
 * detached from the body. A foreign colour shut inside the figure (an open mouth) takes the nearest
 * colour of the character instead: a hole would show the ground through the face.
 */
export function removeEffects(picture: Picture, palette: readonly Colour[]): Picture {
  const cleaned = createPicture(picture.width, picture.height);
  cleaned.data.set(picture.data);
  const nearest = new Map<string, Colour | null>();
  const foreign = new Set<number>();
  const replacement = (colour: Colour): Colour | null => {
    const key = colour.join();
    const known = nearest.get(key);
    if (known !== undefined) {
      return known;
    }
    const closest = palette.reduce<Colour | null>(
      (best, candidate) =>
        !best || distance(candidate, colour) < distance(best, colour) ? candidate : best,
      null,
    );
    const isWorn = closest !== null && distance(closest, colour) <= EFFECT_COLOUR_DISTANCE;
    nearest.set(key, isWorn ? null : closest);
    return isWorn ? null : closest;
  };
  for (let pixel = 0; pixel < picture.width * picture.height; pixel++) {
    const colour = colourAt(picture, pixel);
    if (colour && replacement(colour)) {
      foreign.add(pixel);
    }
  }
  const size = picture.width * picture.height;
  for (const group of groupsOf(foreign, picture.width, false)) {
    const isInside = group.every((pixel) =>
      neighboursOf(pixel, picture.width, false).every(
        (next) => next >= 0 && next < size && colourAt(picture, next) !== null,
      ),
    );
    for (const pixel of group) {
      const colour = colourAt(picture, pixel);
      const worn = isInside && colour ? replacement(colour) : null;
      cleaned.data.set(worn ? [...worn, 255] : [0, 0, 0, 0], pixel * CHANNELS);
    }
  }
  const visible = new Set<number>();
  for (let pixel = 0; pixel < size; pixel++) {
    if (colourAt(cleaned, pixel)) {
      visible.add(pixel);
    }
  }
  const parts = groupsOf(visible, picture.width, true).sort((a, b) => b.length - a.length);
  for (const part of parts.slice(1)) {
    for (const pixel of part) {
      cleaned.data.set([0, 0, 0, 0], pixel * CHANNELS);
    }
  }
  return cleaned;
}

/** Fill the holes of a few pixels shut inside the figure with the colour beside them. */
export function closePinholes(picture: Picture): Picture {
  const closed = createPicture(picture.width, picture.height);
  closed.data.set(picture.data);
  const empty = new Set<number>();
  for (let pixel = 0; pixel < picture.width * picture.height; pixel++) {
    if (!colourAt(picture, pixel)) {
      empty.add(pixel);
    }
  }
  for (const hole of groupsOf(empty, picture.width, false)) {
    const isAtEdge = hole.some((pixel) => {
      const x = pixel % picture.width;
      const y = Math.floor(pixel / picture.width);
      return x === 0 || y === 0 || x === picture.width - 1 || y === picture.height - 1;
    });
    if (hole.length > PINHOLE_SIZE || isAtEdge) {
      continue;
    }
    const beside = hole
      .flatMap((pixel) => neighboursOf(pixel, picture.width, false))
      .map((pixel) => colourAt(picture, pixel))
      .find((colour) => colour !== null);
    for (const pixel of beside ? hole : []) {
      closed.data.set([...(beside ?? []), 255], pixel * CHANNELS);
    }
  }
  return closed;
}

/**
 * Frames where an effect hid part of the body give way to the next whole one, as do the frames
 * `skip` names: an effect in the character's own colours can only be seen by eye.
 */
export function replaceDamaged(
  frames: readonly Picture[],
  skip: readonly number[] = [],
): {
  frames: Picture[];
  replaced: number[];
} {
  const counts = frames.map(visibleCount);
  const isDamaged = (index: number): boolean => {
    const previous = counts[index - 1];
    const next = counts[index + 1];
    return (
      skip.includes(index) ||
      (previous !== undefined &&
        next !== undefined &&
        (counts[index] ?? 0) < DAMAGED_SHARE * Math.min(previous, next))
    );
  };
  const replaced = frames.map((_, index) => index).filter(isDamaged);
  const repaired = frames.map((frame, index) =>
    isDamaged(index)
      ? (frames.find((_, later) => later > index && !isDamaged(later)) ?? frame)
      : frame,
  );
  return { frames: repaired, replaced };
}

/** `count` frame numbers spread evenly from `from` to `to`, both included. */
export function spread(from: number, to: number, count: number): number[] {
  return Array.from({ length: count }, (_, index) =>
    Math.round(from + ((to - from) * index) / Math.max(1, count - 1)),
  );
}

function indexOfExtreme(from: number, to: number, score: (index: number) => number): number {
  let best = from;
  for (let index = from + 1; index <= to; index++) {
    if (score(index) > score(best)) {
      best = index;
    }
  }
  return best;
}

/** The frame that falls at a share of the clip; frame 0 is the still view the AI started from. */
function frameAt(frames: readonly Picture[], share: keyof typeof CLIP_SHARES): number {
  return Math.round((frames.length - 1) * CLIP_SHARES[share]);
}

/** A gesture from `from` to `to` whose widest moment falls on `GESTURE_IMPACT`. */
function gesture(frames: readonly Picture[], from: number, to: number): number[] {
  const rest = frames[0];
  const peak = indexOfExtreme(from + 1, to, (index) => {
    const frame = frames[index];
    return rest && frame ? changedPixels(rest, frame) : 0;
  });
  return [
    ...spread(from, peak, GESTURE_IMPACT + 1),
    ...spread(peak, to, GESTURE_FRAMES - GESTURE_IMPACT).slice(1),
  ];
}

/** Two gestures drawn in one clip, cut where the figure is closest to its rest pose, or at `at`. */
export function cutGestures(
  frames: readonly Picture[],
  at?: number,
): { first: number[]; second: number[] } {
  const rest = frames[0];
  const last = frames.length - 1;
  const cut =
    at ??
    indexOfExtreme(frameAt(frames, "restFrom"), frameAt(frames, "restTo"), (index) => {
      const frame = frames[index];
      return rest && frame ? -changedPixels(rest, frame) : 0;
    });
  return {
    first: gesture(frames, 0, cut),
    second: gesture(frames, cut, last),
  };
}

/** A walk cycle, then the fall that ends the clip. */
export function cutWalkAndFall(frames: readonly Picture[]): { walk: number[]; fall: number[] } {
  const last = frames.length - 1;
  const minWalk = frameAt(frames, "walk");
  const restTop = boundsOf(frames[0] ?? createPicture(0, 0))?.top ?? 0;
  const falling = frames.findIndex(
    (frame, index) => index > minWalk && (boundsOf(frame)?.top ?? 0) >= restTop + FALL_DROP,
  );
  const fallStart = falling < 0 ? frameAt(frames, "restTo") : falling - 1;
  const start = frames[1];
  // The frame that looks like the first step again closes the cycle: it is not played twice.
  const closing = indexOfExtreme(1 + minWalk, Math.max(1 + minWalk, fallStart), (index) => {
    const frame = frames[index];
    return start && frame ? -changedPixels(start, frame) : 0;
  });
  return {
    walk: spread(1, closing, GESTURE_FRAMES + 1).slice(0, GESTURE_FRAMES),
    fall: spread(fallStart, last, GESTURE_FRAMES),
  };
}

/** A slow breath that loops, then the vexed gesture that ends the clip. */
export function cutBreathAndVexation(frames: readonly Picture[]): {
  breath: number[];
  vexation: number[];
} {
  const breathEnd = frameAt(frames, "breathEnd");
  const inhale = spread(0, breathEnd, BREATH_STEPS + 1);
  return {
    breath: [...inhale, ...inhale.slice(1, -1).reverse()],
    vexation: spread(breathEnd + 1, frames.length - 1, GESTURE_FRAMES),
  };
}

function isEyeWhite([red, green, blue]: Colour): boolean {
  return Math.min(red, green, blue) > 215;
}

function isSkin([red, green, blue]: Colour): boolean {
  return red > 215 && green > 130 && green < 215 && blue < 190;
}

function isPaleBrown([red, , blue]: Colour): boolean {
  return red < 150 && red > blue + 25;
}

/** Darken pupils drawn in the brown of the hair, which leave the eyes looking empty. */
export function darkenPupils(picture: Picture): Picture {
  const darkened = createPicture(picture.width, picture.height);
  darkened.data.set(picture.data);
  const top = boundsOf(picture)?.top ?? 0;
  for (let y = top + EYE_ROWS.from; y < Math.min(top + EYE_ROWS.to, picture.height); y++) {
    for (let x = 1; x < picture.width - 1; x++) {
      const pixel = y * picture.width + x;
      const colour = colourAt(picture, pixel);
      const left = colourAt(picture, pixel - 1);
      const right = colourAt(picture, pixel + 1);
      if (!colour || !left || !right || !isPaleBrown(colour)) {
        continue;
      }
      if ((isEyeWhite(left) && isSkin(right)) || (isSkin(left) && isEyeWhite(right))) {
        darkened.data.set(PUPIL, pixel * CHANNELS);
      }
    }
  }
  return darkened;
}
