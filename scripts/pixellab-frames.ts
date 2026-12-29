/** Pixel work of the PixelLab → trainer atlas conversion (plan 346), free of any file access. */

export interface Picture {
  readonly width: number;
  readonly height: number;
  /** RGBA, row by row. */
  readonly data: Uint8Array;
}

export interface Bounds {
  readonly left: number;
  readonly top: number;
  /** Exclusive. */
  readonly right: number;
  /** Exclusive. */
  readonly bottom: number;
}

const CHANNELS = 4;
/** Part of the figure, from the top, that a breath lowers: the legs under it never move. */
const BREATHING_PART = 0.7;
/** The head of these big-headed figures fills their upper half. */
const HEAD_PART = 0.5;
/** Past this distance (RGB), a colour is not one of the character's. */
const FOREIGN_COLOUR_DISTANCE = 60;

export function createPicture(width: number, height: number): Picture {
  return { width, height, data: new Uint8Array(width * height * CHANNELS) };
}

function isVisible(picture: Picture, x: number, y: number): boolean {
  return (picture.data[(y * picture.width + x) * CHANNELS + 3] ?? 0) > 0;
}

/** The box around the visible pixels, or null for an empty picture. */
export function boundsOf(picture: Picture): Bounds | null {
  let left = picture.width;
  let top = picture.height;
  let right = 0;
  let bottom = 0;
  for (let y = 0; y < picture.height; y++) {
    for (let x = 0; x < picture.width; x++) {
      if (isVisible(picture, x, y)) {
        left = Math.min(left, x);
        top = Math.min(top, y);
        right = Math.max(right, x + 1);
        bottom = Math.max(bottom, y + 1);
      }
    }
  }
  return right === 0 ? null : { left, top, right, bottom };
}

/** Draw the visible pixels of `source` on `target`; returns how many fell outside it. */
export function drawOn(target: Picture, source: Picture, left: number, top: number): number {
  let lost = 0;
  for (let y = 0; y < source.height; y++) {
    for (let x = 0; x < source.width; x++) {
      if (!isVisible(source, x, y)) {
        continue;
      }
      const targetX = left + x;
      const targetY = top + y;
      if (targetX < 0 || targetY < 0 || targetX >= target.width || targetY >= target.height) {
        lost++;
        continue;
      }
      const from = (y * source.width + x) * CHANNELS;
      target.data.set(
        source.data.subarray(from, from + CHANNELS),
        (targetY * target.width + targetX) * CHANNELS,
      );
    }
  }
  return lost;
}

export function mirror(picture: Picture): Picture {
  const flipped = createPicture(picture.width, picture.height);
  for (let y = 0; y < picture.height; y++) {
    for (let x = 0; x < picture.width; x++) {
      const from = (y * picture.width + x) * CHANNELS;
      flipped.data.set(
        picture.data.subarray(from, from + CHANNELS),
        (y * picture.width + (picture.width - 1 - x)) * CHANNELS,
      );
    }
  }
  return flipped;
}

/** The same figure, head and chest one pixel lower: the calm breath of a standing trainer. */
export function breatheOut(picture: Picture): Picture {
  const bounds = boundsOf(picture);
  if (!bounds) {
    return picture;
  }
  const waist = bounds.top + Math.round((bounds.bottom - bounds.top) * BREATHING_PART);
  const row = picture.width * CHANNELS;
  const lowered = createPicture(picture.width, picture.height);
  lowered.data.set(picture.data.subarray(waist * row), waist * row);
  lowered.data.set(
    picture.data.subarray(bounds.top * row, (waist - 1) * row),
    (bounds.top + 1) * row,
  );
  return lowered;
}

/** Width of the head: the widest row of the upper half of the figure. */
export function headWidth(picture: Picture): number {
  const bounds = boundsOf(picture);
  if (!bounds) {
    return 0;
  }
  const neck = bounds.top + Math.round((bounds.bottom - bounds.top) * HEAD_PART);
  let widest = 0;
  for (let y = bounds.top; y < neck; y++) {
    let first = -1;
    let last = -1;
    for (let x = bounds.left; x < bounds.right; x++) {
      if (isVisible(picture, x, y)) {
        first = first < 0 ? x : first;
        last = x;
      }
    }
    widest = Math.max(widest, last < 0 ? 0 : last - first + 1);
  }
  return widest;
}

function coloursOf(picture: Picture): [number, number, number][] {
  const colours = new Map<number, [number, number, number]>();
  for (let i = 0; i < picture.data.length; i += CHANNELS) {
    const [red = 0, green = 0, blue = 0, alpha = 0] = picture.data.subarray(i, i + CHANNELS);
    if (alpha > 0) {
      colours.set(red * 65536 + green * 256 + blue, [red, green, blue]);
    }
  }
  return [...colours.values()];
}

/** Share (0 to 1) of the pixels whose colour is far from every colour of the reference. */
export function foreignColourShare(picture: Picture, reference: Picture): number {
  const known = coloursOf(reference);
  let visible = 0;
  let foreign = 0;
  for (let i = 0; i < picture.data.length; i += CHANNELS) {
    const [red = 0, green = 0, blue = 0, alpha = 0] = picture.data.subarray(i, i + CHANNELS);
    if (alpha === 0) {
      continue;
    }
    visible++;
    const isKnown = known.some(
      ([r, g, b]) => Math.hypot(r - red, g - green, b - blue) <= FOREIGN_COLOUR_DISTANCE,
    );
    foreign += isKnown ? 0 : 1;
  }
  return visible === 0 ? 0 : foreign / visible;
}
