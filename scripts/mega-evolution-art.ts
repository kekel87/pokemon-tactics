/**
 * The pictures of the Mega Evolution, drawn here from scratch, pixel by pixel: no picture of the games
 * is copied. `build-move-effects.ts` packs the strips with the other effects and writes the sign.
 *
 * What they show follows the games' own scene: ribbons circle the Pokémon, a shell of light closes on
 * it, turns to stone, cracks and bursts, and the Mega sign lights up above the Mega.
 */

type Rgb = readonly [number, number, number];
/** The colour of a point of a picture, `x` and `y` in -1..1 (`y` down), null where it is empty. */
type Painter = (x: number, y: number) => { color: Rgb; alpha: number } | null;

export interface DrawnStrip {
  width: number;
  height: number;
  frames: number;
  /** RGBA, row by row. */
  pixels: Uint8Array;
}

const WHITE: Rgb = [255, 255, 255];
/** The colours of the Mega sign, from its left edge to its right one; the same as `mega-sign.css`. */
const SIGN_COLORS: readonly Rgb[] = [
  [226, 146, 62],
  [179, 204, 83],
  [92, 185, 231],
  [210, 65, 137],
];
/** Where each colour stands along the slanted gradient, 0 to 1. */
const SIGN_STOPS = [0, 0.34, 0.64, 1] as const;
const SIGN_EDGE: Rgb = [34, 34, 51];

type Point = readonly [number, number];
/**
 * The Mega sign: an S of two strands joined by rungs. Drawn from its centre, 1 up and down; turned half
 * a turn it is itself, so only half of its edge and two of its four holes are written.
 */
const SIGN_HALF_EDGE: readonly Point[] = [
  [0.16, -1],
  [-0.18, -0.9],
  [-0.5, -0.68],
  [-0.71, -0.42],
  [-0.755, -0.2],
  [-0.7, 0.02],
  [-0.55, 0.2],
  [-0.35, 0.35],
  [-0.17, 0.49],
  [-0.06, 0.63],
  [-0.02, 0.78],
  [-0.04, 0.95],
];
const SIGN_HALF_HOLES: readonly (readonly Point[])[] = [
  [
    [-0.34, -0.585],
    [-0.21, -0.665],
    [-0.06, -0.73],
    [-0.06, -0.58],
    [-0.02, -0.445],
    [-0.18, -0.51],
  ],
  [
    [-0.475, -0.45],
    [-0.52, -0.38],
    [-0.55, -0.3],
    [-0.3, -0.19],
    [0, -0.075],
    [0.46, 0.065],
    [0.34, -0.07],
    [0.18, -0.19],
    [-0.15, -0.29],
  ],
];
const halfTurn = (points: readonly Point[]): readonly Point[] => points.map(([x, y]) => [-x, -y]);
const SIGN_EDGE_POINTS = [...SIGN_HALF_EDGE, ...halfTurn(SIGN_HALF_EDGE)];
const SIGN_HOLES = [...SIGN_HALF_HOLES, ...SIGN_HALF_HOLES.map(halfTurn)];
const SHELL_LIGHTS: readonly Rgb[] = [
  [150, 240, 255],
  [255, 255, 255],
  [255, 170, 235],
  [255, 236, 170],
  [170, 255, 205],
];
const STONE_SHADES: readonly Rgb[] = [
  [74, 72, 92],
  [102, 100, 120],
  [134, 132, 150],
  [172, 170, 186],
];
const CRACK_LIGHT: Rgb = [255, 226, 130];
const CRACK_HEART: Rgb = [255, 140, 40];
const RIBBON_COLOR: Rgb = [255, 130, 215];

/** A repeatable number in 0..1 for a seed: the same pictures at every build. */
function noise(seed: number): number {
  const value = Math.sin(seed * 127.1 + 11.7) * 43758.5453;
  return value - Math.floor(value);
}

/** `position` wrapped around `colors`, in flat bands (pixel art, no gradient). */
function band(colors: readonly Rgb[], position: number): Rgb {
  const wrapped = position - Math.floor(position);
  return colors[Math.floor(wrapped * colors.length)] ?? WHITE;
}

function mix(from: Rgb, to: Rgb, amount: number): Rgb {
  const channel = (index: 0 | 1 | 2): number => from[index] + (to[index] - from[index]) * amount;
  return [channel(0), channel(1), channel(2)];
}

/** Paints `frames` square pictures side by side, each pixel the average of `samples`² points. */
function drawStrip(
  size: number,
  frames: number,
  painterOf: (frame: number) => Painter,
  samples = 1,
): DrawnStrip {
  const width = size * frames;
  const pixels = new Uint8Array(width * size * 4);
  for (let frame = 0; frame < frames; frame += 1) {
    const paint = painterOf(frame);
    for (let row = 0; row < size; row += 1) {
      for (let column = 0; column < size; column += 1) {
        const sum = [0, 0, 0, 0];
        for (let sample = 0; sample < samples * samples; sample += 1) {
          const x = (column + ((sample % samples) + 0.5) / samples) / size;
          const y = (row + (Math.floor(sample / samples) + 0.5) / samples) / size;
          const point = paint(x * 2 - 1, y * 2 - 1);
          if (point) {
            point.color.forEach((channel, index) => {
              sum[index] = (sum[index] ?? 0) + channel * point.alpha;
            });
            sum[3] = (sum[3] ?? 0) + point.alpha;
          }
        }
        const [red = 0, green = 0, blue = 0, alpha = 0] = sum;
        if (alpha > 0) {
          const offset = (row * width + frame * size + column) * 4;
          pixels[offset] = Math.round(red / alpha);
          pixels[offset + 1] = Math.round(green / alpha);
          pixels[offset + 2] = Math.round(blue / alpha);
          pixels[offset + 3] = Math.round((alpha / (samples * samples)) * 255);
        }
      }
    }
  }
  return { width, height: size, frames, pixels };
}

function isInside(points: readonly Point[], x: number, y: number): boolean {
  let inside = false;
  points.forEach(([x1, y1], index) => {
    const [x2, y2] = points[(index + 1) % points.length] ?? [x1, y1];
    if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) {
      inside = !inside;
    }
  });
  return inside;
}

function isOnSign(x: number, y: number): boolean {
  return isInside(SIGN_EDGE_POINTS, x, y) && !SIGN_HOLES.some((hole) => isInside(hole, x, y));
}

/** The Mega sign, `radius` high from its centre, on a dark edge that keeps it readable anywhere. */
function signAt(x: number, y: number, radius: number, edge = 0.09): Rgb | null {
  const [u, v] = [x / radius, y / radius];
  if (isOnSign(u, v)) {
    const along = Math.min(1, Math.max(0, 0.5 + 0.6 * u + 0.18 * v));
    const next = Math.max(
      1,
      SIGN_STOPS.findIndex((stop) => along <= stop),
    );
    const [from = 0, to = 1] = [SIGN_STOPS[next - 1], SIGN_STOPS[next]];
    return mix(
      SIGN_COLORS[next - 1] ?? WHITE,
      SIGN_COLORS[next] ?? WHITE,
      (along - from) / (to - from),
    );
  }
  const isEdge = [0, 1, 2, 3, 4, 5, 6, 7].some((step) => {
    const angle = (step * Math.PI) / 4;
    return isInside(SIGN_EDGE_POINTS, u + Math.cos(angle) * edge, v + Math.sin(angle) * edge);
  });
  return isEdge ? SIGN_EDGE : null;
}

/** The sign alone, for the icons beside a Pokémon's HP bar. */
export function drawMegaSignIcon(size: number): DrawnStrip {
  return drawStrip(
    size,
    1,
    () => (x, y) => {
      const color = signAt(x, y, 0.92);
      return color && { color, alpha: 1 };
    },
    4,
  );
}

/** The sign lighting up above the Mega: a spark, a flash, the sign and its rays, gone in light. */
function drawSignReveal(): DrawnStrip {
  const frames = 10;
  // Drawn at its shown size, a pixel for a sprite's: shrunk, its rungs would break.
  const paint =
    (frame: number): Painter =>
    (x, y) => {
      const distance = Math.hypot(x, y);
      const spark = Math.abs(x) * Math.abs(y);
      if (frame < 2) {
        const reach = frame === 0 ? 0.4 : 0.95;
        return distance < reach && spark < 0.03 * reach ? { color: WHITE, alpha: 1 } : null;
      }
      const whiteness = [0.85, 0.4, 0, 0, 0, 0, 0.45, 0.9][frame - 2] ?? 0;
      const color = signAt(x, y, 0.72, 0.13);
      if (color) {
        return { color: mix(color, WHITE, whiteness), alpha: frame === frames - 1 ? 0.6 : 1 };
      }
      const turn = (Math.atan2(y, x) / (Math.PI * 2) + 1) * 8 + frame * 0.25;
      const isRay = Math.abs(turn - Math.round(turn)) < 0.1 && distance > 0.84;
      const reach = frame % 2 === 0 ? 1.1 : 0.98;
      return isRay && distance < reach && frame < frames - 1
        ? { color: band(SIGN_COLORS, Math.round(turn) / 4), alpha: 0.9 }
        : null;
    };
  return drawStrip(20, frames, paint, 4);
}

/** The plates of the stone shell: each point of it belongs to the nearest of these. */
const PLATES = Array.from({ length: 15 }, (_, index) => {
  const angle = index * 2.4;
  const radius = Math.sqrt((index + 0.5) / 15) * 0.9;
  return {
    x: Math.cos(angle) * radius + (noise(index) - 0.5) * 0.2,
    y: Math.sin(angle) * radius + (noise(index + 40) - 0.5) * 0.2,
  };
});

/** The plate a point is on, how close it is to the next one, and which joint that is (0..1). */
function plateAt(x: number, y: number): { plate: number; gap: number; joint: number } {
  const ranked = PLATES.map((plate, index) => ({
    index,
    distance: Math.hypot(plate.x - x, plate.y - y),
  })).sort((a, b) => a.distance - b.distance);
  const [first, second] = ranked;
  if (!(first && second)) {
    return { plate: 0, gap: 1, joint: 1 };
  }
  const low = Math.min(first.index, second.index);
  const high = Math.max(first.index, second.index);
  return {
    plate: first.index,
    gap: second.distance - first.distance,
    joint: noise(low * 31 + high * 7),
  };
}

/** Frames of the `mega-shell` strip: it closes, swirls, turns to stone, then cracks. */
const SHELL_CLOSING_FRAMES = 3;
const SHELL_LIGHT_FRAMES = 6;
const SHELL_CRACK_FRAMES = 5;
const SHELL_RADIUS = 0.8;

function drawShell(): DrawnStrip {
  const frames = SHELL_CLOSING_FRAMES + SHELL_LIGHT_FRAMES + SHELL_CRACK_FRAMES;
  return drawStrip(64, frames, (frame) => {
    const lightFrame = frame - SHELL_CLOSING_FRAMES;
    const crackFrame = lightFrame - SHELL_LIGHT_FRAMES;
    const cracked = crackFrame / (SHELL_CRACK_FRAMES - 1);
    return (x, y) => {
      const distance = Math.hypot(x, y) / SHELL_RADIUS;
      const angle = Math.atan2(y, x) / (Math.PI * 2);
      if (distance > 1) {
        // Light escapes by the cracks, further and further.
        const turn = (angle + 1) * 26;
        const ray = Math.round(turn);
        const reach = 1 + cracked * 0.28 * (0.4 + noise(ray));
        const width = 0.42 * (1 - (distance - 1) / 0.3);
        return crackFrame > 0 &&
          noise(ray + 90) < 0.3 + cracked * 0.4 &&
          distance < reach &&
          Math.abs(turn - ray) < width
          ? { color: CRACK_LIGHT, alpha: 0.85 }
          : null;
      }
      // Soap-bubble bands, drifting: one full turn of the colours over the loop.
      const drift = lightFrame / SHELL_LIGHT_FRAMES;
      const wave = drift * Math.PI * 2;
      const light = band(
        SHELL_LIGHTS,
        y * 0.55 +
          x * 0.25 +
          0.13 * Math.sin(x * 5 + wave) +
          0.1 * Math.cos(y * 6 - x * 3 - wave) +
          drift,
      );
      const isGlint = Math.hypot((x + 0.3) / 0.22, (y + 0.36) / 0.13) < 1;
      if (crackFrame < 0) {
        const isRim = distance > 0.9;
        const opening = 0.75 - (frame / SHELL_CLOSING_FRAMES) * 0.75;
        if (lightFrame < 0 && distance < opening) {
          return null;
        }
        return {
          color: isRim || isGlint ? WHITE : mix(light, WHITE, 0.15),
          alpha: lightFrame < 0 ? 0.7 : 0.94,
        };
      }
      const { plate, gap, joint } = plateAt(x, y);
      if (gap < 0.05 + cracked * 0.05 && joint < 0.15 + cracked) {
        return { color: gap < 0.035 + cracked * 0.03 ? CRACK_LIGHT : CRACK_HEART, alpha: 1 };
      }
      // Lit from the top left, each plate a little apart from its neighbours.
      const shade = 0.55 - (x + y) * 0.38 - distance * 0.2 + (noise(plate + 7) - 0.5) * 0.35;
      const step = Math.min(STONE_SHADES.length - 1, Math.max(0, Math.floor(shade * 4)));
      const stone = STONE_SHADES[step] ?? WHITE;
      return { color: crackFrame === 0 ? mix(stone, light, 0.45) : stone, alpha: 1 };
    };
  });
}

/** Pieces of the shell, one shape a frame. */
function drawShards(): DrawnStrip {
  return drawStrip(16, 6, (frame) => {
    const corners = Array.from({ length: 4 }, (_, corner) => {
      const angle = ((corner + noise(frame * 9 + corner) * 0.7) / 4) * Math.PI * 2;
      const radius = 0.45 + noise(frame * 13 + corner + 3) * 0.5;
      return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
    });
    return (x, y) => {
      // Inside every edge: how far from the nearest one.
      const inside = Math.min(
        ...corners.map((from, index) => {
          const to = corners[(index + 1) % corners.length] ?? from;
          const length = Math.hypot(to.x - from.x, to.y - from.y);
          return ((to.x - from.x) * (y - from.y) - (to.y - from.y) * (x - from.x)) / length;
        }),
      );
      if (inside < 0) {
        return null;
      }
      const shade = STONE_SHADES[x + y < 0 ? 3 : 1] ?? WHITE;
      return { color: inside < 0.13 ? CRACK_LIGHT : shade, alpha: 1 };
    };
  });
}

/** Two ribbons of light circling the Pokémon, each a tilted ring, brighter where it passes in front. */
function drawRibbons(): DrawnStrip {
  const frames = 8;
  return drawStrip(64, frames, (frame) => (x, y) => {
    for (const side of [1, -1]) {
      const height = y - side * x * 0.45 + side * 0.12;
      const reach = 0.86 - Math.abs(side - 1) * 0.06;
      const ring = Math.hypot(x / reach, height / 0.26);
      const turn = Math.atan2(height / 0.26, x / reach) / (Math.PI * 2);
      const along = turn * side + frame / frames + (side < 0 ? 0.35 : 0);
      const tail = along - Math.floor(along);
      const isFront = height > 0;
      if (tail < 0.62 && Math.abs(ring - 1) < 0.05 + tail * 0.17) {
        return {
          color: tail > 0.5 ? WHITE : RIBBON_COLOR,
          alpha: (isFront ? 1 : 0.45) * Math.min(1, 0.35 + tail * 1.3),
        };
      }
    }
    return null;
  });
}

/** A streak of golden light, upright, its head at the top. */
function drawStreak(): DrawnStrip {
  return drawStrip(
    24,
    1,
    () => (x, y) =>
      Math.abs(x) < 0.09 * (1.15 - (y + 1) / 2)
        ? { color: y < -0.3 ? WHITE : CRACK_LIGHT, alpha: 1 - ((y + 1) / 2) * 0.8 }
        : null,
  );
}

/** The shell gone in a burst of light, its points shorter and thinner until nothing is left. */
function drawFlash(): DrawnStrip {
  const frames = 4;
  return drawStrip(64, frames, (frame) => (x, y) => {
    const distance = Math.hypot(x, y);
    const turn = (Math.atan2(y, x) / (Math.PI * 2) + 1) * 12;
    const point = 1 - Math.abs(turn - Math.round(turn)) * 2;
    const strength = 1 - frame / frames;
    const heart = 0.62 * strength;
    const reach = heart + (0.95 - heart) * point ** 3 * (Math.round(turn) % 2 === 0 ? 1 : 0.7);
    if (distance > reach || (frame > 1 && distance < heart * 0.6)) {
      return null;
    }
    return {
      color: distance < heart ? WHITE : distance < reach * 0.8 ? CRACK_LIGHT : RIBBON_COLOR,
      alpha: 0.6 + 0.4 * strength,
    };
  });
}

/** Sheet entry key → its pictures, among the strips of `build-move-effects.ts`. */
export const MEGA_EVOLUTION_STRIPS: Readonly<Record<string, () => DrawnStrip>> = {
  "mega-flash": drawFlash,
  "mega-ribbons": drawRibbons,
  "mega-shard": drawShards,
  "mega-shell": drawShell,
  "mega-sign": drawSignReveal,
  "mega-streak": drawStreak,
};
