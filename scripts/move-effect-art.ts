/**
 * Pictures of the moves' own effects that no strip of the sheet shows well, drawn here from scratch,
 * pixel by pixel: no picture of the games is copied. `build-move-effects.ts` packs them with the rest.
 */

export type Rgb = readonly [number, number, number];
interface Dot {
  color: Rgb;
  alpha: number;
}
/** What a picture shows at a point, in pixels from its top left corner; null where it is empty. */
export type Painter = (x: number, y: number) => Dot | null;

export interface DrawnStrip {
  width: number;
  height: number;
  frames: number;
  /** RGBA, row by row. */
  pixels: Uint8Array;
}

export const WHITE: Rgb = [255, 255, 255];
export const OUTLINE: Rgb = [58, 42, 44];

/** A repeatable number in 0..1 for a seed: the same pictures at every build. */
export function noise(seed: number): number {
  const value = Math.sin(seed * 127.1 + 11.7) * 43758.5453;
  return value - Math.floor(value);
}

export function clamp(value: number): number {
  return Math.min(1, Math.max(0, value));
}

export function solid(color: Rgb, alpha = 1): Dot {
  return { color, alpha };
}

/** One of `shades`, darkest first, for a light of 0..1: flat steps, as pixel art has. */
export function shaded(shades: readonly Rgb[], light: number): Rgb {
  const step = Math.floor(clamp(light) * shades.length);
  return shades[Math.min(shades.length - 1, step)] ?? WHITE;
}

/** Paints `frames` pictures side by side, one point a pixel. */
export function drawStrip(
  frameWidth: number,
  height: number,
  frames: number,
  painterOf: (frame: number) => Painter,
): DrawnStrip {
  const width = frameWidth * frames;
  const pixels = new Uint8Array(width * height * 4);
  for (let frame = 0; frame < frames; frame += 1) {
    const paint = painterOf(frame);
    for (let row = 0; row < height; row += 1) {
      for (let column = 0; column < frameWidth; column += 1) {
        const dot = paint(column + 0.5, row + 0.5);
        if (dot) {
          pixels.set(
            [...dot.color, Math.round(dot.alpha * 255)],
            (row * width + frame * frameWidth + column) * 4,
          );
        }
      }
    }
  }
  return { width, height, frames, pixels };
}

const BEAK_SHADES: readonly Rgb[] = [
  [176, 118, 58],
  [222, 164, 84],
  [246, 206, 126],
  [255, 238, 188],
];
const GROOVE_SHADES: readonly Rgb[] = [
  [84, 50, 34],
  [122, 76, 44],
];

/** Bec Vrille's drill bit, its point down; the groove runs down to the point as it turns. */
function drawDrill(): DrawnStrip {
  const width = 26;
  const height = 44;
  const frames = 6;
  return drawStrip(width, height, frames, (frame) => (x, y) => {
    const top = 5;
    const along = (y - top) / (height - 1 - top);
    const half = 12 * (1 - Math.max(0, along)) + 0.6;
    const across = (x - width / 2) / half;
    // The butt of the bit is round, seen a little from behind.
    const isButt = along < 0 && Math.hypot((x - width / 2) / 12.6, (y - top) / 4.6) <= 1;
    if (!isButt && (along < 0 || along > 1 || Math.abs(across) > 1)) {
      return null;
    }
    if (isButt) {
      return solid(Math.hypot((x - width / 2) / 11, (y - top) / 3.2) > 1 ? OUTLINE : [150, 96, 50]);
    }
    if (Math.abs(x - width / 2) > half - 1 && along < 0.94) {
      return solid(OUTLINE);
    }
    const light = 0.62 - across * 0.55;
    const turn = along * 3.4 + (Math.asin(across) / Math.PI) * 0.7 - frame / frames;
    const groove = turn - Math.floor(turn);
    return solid(groove < 0.36 ? shaded(GROOVE_SHADES, light) : shaded(BEAK_SHADES, light));
  });
}

/** Gashes torn from the top right to the bottom left, their heart white, then thinning out. */
export function drawGash({
  cuts,
  width,
  glow,
  rim,
}: {
  /** Each gash's distance from the diagonal, and its half length (0..0.5 of the diagonal). */
  cuts: readonly (readonly [number, number])[];
  width: number;
  glow: Rgb;
  rim: Rgb;
}): DrawnStrip {
  const size = 48;
  const frames = 7;
  return drawStrip(size, size, frames, (frame) => {
    const drawn = clamp((frame + 1) / 3);
    const gone = clamp((frame - 3) / 4);
    return (x, y) => {
      // Along the gash (0..1, from the top right), then across it.
      const along = (size - x + y) / (size * 2);
      const across = (x + y - size) / Math.SQRT2;
      for (const [aside, reach] of cuts) {
        const position = (along - (0.5 - reach)) / (reach * 2);
        if (position < gone * 0.8 || position > drawn) {
          continue;
        }
        const bow = Math.sin(position * Math.PI);
        const distance = Math.abs(across - aside - (bow - 0.6) * 5);
        const half = width * bow ** 0.6 * (1 - gone * 0.6);
        if (distance < half) {
          const depth = distance / half;
          return solid(depth < 0.38 ? WHITE : depth < 0.7 ? glow : rim);
        }
      }
      return null;
    };
  });
}

const GLOVE_SHADES: readonly Rgb[] = [
  [176, 72, 30],
  [226, 112, 40],
  [255, 158, 66],
  [255, 206, 122],
];

export const FIST_SIZE = 30;

/** A clenched fist seen from the front: four knuckles, and the thumb folded under them. */
export function fistPainter(shades: readonly Rgb[]): Painter {
  /** How far outside a round-cornered block a point is; negative inside. */
  const block = (x: number, y: number, half: readonly [number, number], corner: number): number => {
    const outX = Math.max(0, Math.abs(x) - half[0] + corner);
    const outY = Math.max(0, Math.abs(y) - half[1] + corner);
    return Math.hypot(outX, outY) - corner;
  };
  return (x, y) => {
    const dx = x - FIST_SIZE / 2;
    const dy = y - FIST_SIZE / 2;
    const thumb = block(dx + 2, dy - 6.5, [8, 3.4], 3.2);
    if (thumb < 0) {
      return solid(thumb > -1.1 ? OUTLINE : shaded(shades, 0.7 - (dy - 6.5) / 9));
    }
    const finger = Math.min(3, Math.max(0, Math.floor((dx + 12.8) / 6.4)));
    const middle = finger * 6.4 - 9.6;
    const top = finger === 0 || finger === 3 ? 1 : 0;
    const knuckle = block(dx - middle, dy + 3 - top, [3.6, 9.4 - top], 3);
    const palm = block(dx, dy - 5, [11.5, 7.5], 5);
    if (knuckle >= 0 && palm >= 0) {
      return null;
    }
    if (knuckle < -1 || (palm < -1 && dy > 3)) {
      return solid(shaded(shades, 0.62 - (dx - middle) / 16 - dy / 22));
    }
    return solid(OUTLINE);
  };
}

const GRIME_SHADES: readonly Rgb[] = [
  [66, 40, 74],
  [98, 62, 104],
  [134, 88, 130],
  [170, 126, 158],
];
const BONE: Rgb = [240, 234, 214];
const TIN: Rgb = [176, 188, 200];
const PEEL: Rgb = [240, 206, 74];
const MOULD: Rgb = [122, 168, 72];

/** Détricanon's load: a ball of filth stuck with rubbish, tumbling. */
function drawGarbageBall(): DrawnStrip {
  const size = 32;
  const frames = 8;
  const stuck = [
    { angle: 0.3, radius: 7, half: [4.4, 1.5], color: BONE },
    { angle: 2.1, radius: 8, half: [2.8, 3.4], color: TIN },
    { angle: 3.7, radius: 7.5, half: [4, 1.8], color: PEEL },
    { angle: 5.2, radius: 8.5, half: [2.6, 2.6], color: MOULD },
  ] as const;
  return drawStrip(size, size, frames, (frame) => (x, y) => {
    const spin = (frame / frames) * Math.PI * 2;
    const dx = x - size / 2;
    const dy = y - size / 2;
    const localX = dx * Math.cos(spin) + dy * Math.sin(spin);
    const localY = dy * Math.cos(spin) - dx * Math.sin(spin);
    for (const { angle, radius, half, color } of stuck) {
      const bitX = localX - Math.cos(angle) * radius;
      const bitY = localY - Math.sin(angle) * radius;
      const inside = Math.max(Math.abs(bitX) / half[0], Math.abs(bitY) / half[1]);
      if (inside <= 1) {
        return solid(color);
      }
      if (Math.max(Math.abs(bitX) - half[0], Math.abs(bitY) - half[1]) < 1) {
        return solid(OUTLINE);
      }
    }
    const turn = Math.atan2(localY, localX);
    const edge = 12.4 + 1.3 * Math.sin(turn * 5) + 0.8 * Math.sin(turn * 3 + 1);
    const distance = Math.hypot(dx, dy);
    if (distance > edge) {
      return null;
    }
    const light = 0.55 - (dx + dy) / 34 + 0.12 * Math.sin(localX * 0.9) * Math.sin(localY * 0.8);
    return solid(distance > edge - 1.2 ? OUTLINE : shaded(GRIME_SHADES, light));
  });
}

/** Rubbish on its own, one piece a frame: a bone, a tin, a peel, a lump of filth. */
function drawRubbish(): DrawnStrip {
  const size = 14;
  const shapes: readonly { color: Rgb; inside: (x: number, y: number) => number }[] = [
    {
      color: BONE,
      inside: (x, y) =>
        Math.min(
          Math.max(Math.abs(x) - 3.6, Math.abs(y) - 1.1),
          ...[-1, 1].flatMap((side) =>
            [-1, 1].map((end) => Math.hypot(x - side * 3.8, y - end * 1.5) - 1.6),
          ),
        ),
    },
    { color: TIN, inside: (x, y) => Math.max(Math.abs(x) - 3, Math.abs(y) - 4) },
    {
      color: PEEL,
      inside: (x, y) => Math.max(Math.hypot(x, y + 2) - 5.6, 3.6 - Math.hypot(x, y + 4)),
    },
    { color: [134, 88, 130], inside: (x, y) => Math.hypot(x, y * 1.2) - 3.8 },
  ];
  return drawStrip(size, size, shapes.length, (frame) => (x, y) => {
    const shape = shapes[frame];
    const gap = shape ? shape.inside(x - size / 2, y - size / 2) : 1;
    return !shape || gap > 1 ? null : solid(gap > 0 ? OUTLINE : shape.color);
  });
}

const WIND_SHADES: readonly Rgb[] = [
  [112, 142, 188],
  [160, 188, 222],
  [208, 226, 244],
  [255, 255, 255],
];

/** Vent Violent's funnel, its foot at the bottom: bands of wind running round it. */
function drawTwister(): DrawnStrip {
  const width = 48;
  const height = 64;
  const frames = 6;
  return drawStrip(width, height, frames, (frame) => (x, y) => {
    const up = 1 - y / height;
    const sway = Math.sin(up * 5 + (frame / frames) * Math.PI * 2) * 2.4 * up;
    const half = 3.5 + 17 * up ** 1.15;
    const across = (x - width / 2 - sway) / half;
    if (Math.abs(across) > 1) {
      return null;
    }
    // Each band sags in the middle: the near side of a ring seen from above.
    const sag = Math.sqrt(1 - across * across) * (0.9 + 2.4 * up);
    const turn = (y - sag) / 7.5 + across * 0.35 - (frame / frames) * 2;
    const band = turn - Math.floor(turn);
    if (band > 0.72) {
      return null;
    }
    const light = band < 0.16 ? 1 : 0.66 - Math.abs(across + 0.25) * 0.55;
    return solid(shaded(WIND_SHADES, light), up > 0.93 ? 0.6 : 0.92);
  });
}

const SLIME_SHADES: readonly Rgb[] = [
  [74, 24, 98],
  [118, 40, 146],
  [164, 70, 190],
  [208, 128, 226],
];

/** A crest of sludge standing on the ground: it swells, curls over, then slumps. */
function drawSludgeCrest(): DrawnStrip {
  const width = 44;
  const height = 32;
  const heights = [6, 15, 23, 26, 20, 12, 5];
  return drawStrip(width, height, heights.length, (frame) => (x, y) => {
    const across = (x - width / 2) / (width / 2 - 1);
    const body = Math.max(0, 1 - across * across) ** 0.8;
    // Its foot is round too: a mound, not a wall.
    const foot = height - 5 * across * across;
    const tall = heights[frame] ?? 0;
    const lumps = 2 * Math.sin(x * 0.34 + frame * 1.3) + 0.8 * Math.sin(x * 0.6 - frame);
    const surface = height - 3 - (tall + lumps) * body;
    if (!(y > surface) || y > foot || Math.abs(across) > 1) {
      return null;
    }
    const depth = y - surface;
    const drip = Math.sin(x * 0.8 + frame) * 2.5;
    if (depth < 1.2) {
      return solid(SLIME_SHADES[0] ?? WHITE);
    }
    const isBubble = noise(Math.floor(x / 4) * 7 + Math.floor((y + frame * 3) / 4) * 13) > 0.9;
    const light = depth < 4 + drip ? 0.95 : 0.62 - depth / 40 + (isBubble ? 0.35 : 0);
    return solid(shaded(SLIME_SHADES, light), 0.94);
  });
}

const HEAT_SHADES: readonly Rgb[] = [
  [232, 70, 24],
  [255, 128, 32],
  [255, 188, 72],
  [255, 238, 170],
];

/** Canicule's breath: tongues of burning air streaming down the picture. */
function drawHeatWave(): DrawnStrip {
  const width = 40;
  const height = 40;
  const frames = 6;
  return drawStrip(width, height, frames, (frame) => (x, y) => {
    const phase = (frame / frames) * Math.PI * 2;
    const dx = (x - width / 2) / (width / 2);
    const dy = (y - height / 2) / (height / 2);
    // Three wavy bands, one behind the other, bulging ahead.
    const bow = y + dx * dx * 9 + 1.8 * Math.sin(x * 0.45 + phase);
    const step = bow / 13 - frame / frames;
    const band = step - Math.floor(step);
    const fade = 1 - Math.hypot(dx * 0.95, dy * 0.85) ** 3;
    if (band > 0.52 || fade <= 0) {
      return null;
    }
    return solid(shaded(HEAT_SHADES, 0.15 + band * 1.7), 0.85 * clamp(fade * 1.4));
  });
}

/** Snowflakes by size, `#` white and `+` pale blue. */
const FLAKES: readonly (readonly string[])[] = [
  [
    ".....+.....",
    ".+..+#+..+.",
    "..#..#..#..",
    "...#.#.#...",
    ".+..###..+.",
    "+#########+",
    ".+..###..+.",
    "...#.#.#...",
    "..#..#..#..",
    ".+..+#+..+.",
    ".....+.....",
  ],
  [
    "...........",
    "...........",
    "...+.#.+...",
    "....###....",
    "...+###+...",
    "..#######..",
    "...+###+...",
    "....###....",
    "...+.#.+...",
    "...........",
    "...........",
  ],
  [
    "...........",
    "...........",
    "...........",
    "....+#+....",
    "...+###+...",
    "...#####...",
    "...+###+...",
    "....+#+....",
    "...........",
    "...........",
    "...........",
  ],
];

function drawSnowflakes(): DrawnStrip {
  return drawStrip(11, 11, FLAKES.length, (frame) => (x, y) => {
    const dot = FLAKES[frame]?.[Math.floor(y)]?.[Math.floor(x)];
    return dot === "#" ? solid(WHITE) : dot === "+" ? solid([176, 220, 255]) : null;
  });
}

const VINE_SHADES: readonly Rgb[] = [
  [30, 96, 44],
  [58, 146, 58],
  [116, 196, 78],
  [176, 232, 122],
];

/** A vine cracking like a whip, root at the top: the bow it makes runs down to its tip. */
function drawVine(): DrawnStrip {
  const width = 24;
  const height = 64;
  const frames = 6;
  return drawStrip(width, height, frames, (frame) => (x, y) => {
    const along = y / height;
    const crest = (frame + 0.5) / frames;
    const bow =
      8.4 * Math.exp(-(((along - crest) / 0.2) ** 2)) * (frame % 2 === 0 ? 1 : -1) +
      1.6 * Math.sin(along * 9 + frame);
    const middle = width / 2 + bow * Math.sin(along * Math.PI) ** 0.5;
    const half = 2.7 - along * 1.1;
    const across = (x - middle) / half;
    if (Math.abs(across) <= 1) {
      return solid(shaded(VINE_SHADES, 0.6 - across * 0.45));
    }
    // A leaf here and there, on one side then the other.
    const knot = Math.round(along * 5 - 0.5) + 0.5;
    const side = Math.floor(knot) % 2 === 0 ? 1 : -1;
    const leafX = (x - middle) * side - 5;
    const leafY = y - (knot / 5) * height;
    const isLeaf = Math.hypot(leafX / 3.4, (leafY + leafX * 0.4) / 2) < 1;
    return isLeaf ? solid(shaded(VINE_SHADES, leafY < 0 ? 0.8 : 0.4)) : null;
  });
}

const SEED_SHADES: readonly Rgb[] = [
  [112, 70, 34],
  [168, 112, 54],
  [222, 172, 96],
];

/** Vampigraine: the seed, then the shoot that opens out of it, its foot at the bottom. */
function drawSprout(): DrawnStrip {
  const width = 28;
  const height = 32;
  const frames = 7;
  return drawStrip(width, height, frames, (frame) => (x, y) => {
    const dx = x - width / 2;
    const up = height - y;
    const growth = frame / (frames - 1);
    const stem = 24 * growth;
    const curl = Math.sin(up * 0.28) * 2.2 * growth;
    // Two pairs of leaves, the lower one first.
    for (const [node, reach] of [
      [0.5, 9],
      [0.95, 11],
    ] as const) {
      const open = clamp((growth - node * 0.55) / 0.4);
      const leafUp = up - stem * node - Math.abs(dx - curl) * 0.35;
      const outwards = Math.abs(dx - curl) / (reach * open + 0.01);
      const half = 3.4 * open * Math.sqrt(Math.max(0, outwards * (1 - outwards))) * 2;
      if (outwards < 1 && Math.abs(leafUp) < half) {
        const isRim = Math.abs(leafUp) > half - 1;
        return solid(shaded(VINE_SHADES, isRim ? 0 : leafUp > 0 ? 0.95 : 0.6));
      }
    }
    if (up < stem && Math.abs(dx - curl) < 1.5) {
      return solid(shaded(VINE_SHADES, dx < curl ? 0.6 : 0.3));
    }
    const seed = Math.hypot(dx / 5, (up - 4) / 3.9);
    if (seed <= 1) {
      return solid(seed > 0.8 ? OUTLINE : shaded(SEED_SHADES, 0.6 - dx / 10 + (up - 4) / 12));
    }
    return null;
  });
}

const LEAF_RIM: Rgb = [18, 74, 34];
const LEAF_VEIN: Rgb = [112, 178, 62];
const LEAF_LIGHT: Rgb = [242, 255, 184];
const LEAF_SHADE: Rgb = [200, 244, 116];

/** A pale leaf ringed with dark green, spinning: it reads on a green Pokémon as on the grass. */
function drawRazorLeaf(): DrawnStrip {
  const size = 20;
  const frames = 8;
  return drawStrip(size, size, frames, (frame) => (x, y) => {
    const spin = (frame / frames) * Math.PI * 2;
    const dx = x - size / 2;
    const dy = y - size / 2;
    const along = (dx * Math.cos(spin) + dy * Math.sin(spin)) / 9.5;
    const across = dy * Math.cos(spin) - dx * Math.sin(spin);
    const half = 5 * (1 - along * along) * (1 - 0.3 * along);
    if (Math.abs(along) >= 1 || Math.abs(across) > half) {
      return null;
    }
    if (Math.abs(across) > half - 1.4 || Math.abs(along) > 0.88) {
      return solid(LEAF_RIM);
    }
    return solid(Math.abs(across) < 0.6 ? LEAF_VEIN : across < 0 ? LEAF_LIGHT : LEAF_SHADE);
  });
}

const HORN_SHADES: readonly Rgb[] = [
  [92, 52, 128],
  [148, 96, 190],
  [206, 160, 236],
  [250, 236, 255],
];

/** Mégacorne's horn, its point down: smooth, ringed near its root. */
function drawHorn(): DrawnStrip {
  const width = 18;
  const height = 44;
  return drawStrip(width, height, 1, () => (x, y) => {
    const along = y / height;
    const half = 8.2 * (1 - along) ** 0.8 + 0.5;
    const across = (x - width / 2) / half;
    if (Math.abs(across) > 1) {
      return null;
    }
    if (Math.abs(x - width / 2) > half - 1.1 || y < 1) {
      return solid(OUTLINE);
    }
    const isRing = along < 0.42 && (y + across * across * 3) % 6 < 1.4;
    return solid(shaded(HORN_SHADES, isRing ? 0.1 : 0.66 - across * 0.5));
  });
}

const SCALE_SHADES: readonly Rgb[] = [
  [54, 40, 150],
  [92, 84, 220],
  [140, 160, 255],
  [226, 240, 255],
];

/** One dragon scale, tumbling end over end: a rounded shield with a ridge down its middle. */
function drawDragonScale(): DrawnStrip {
  const size = 18;
  const frames = 8;
  return drawStrip(size, size, frames, (frame) => (x, y) => {
    const spin = (frame / frames) * Math.PI * 2;
    const dx = x - size / 2;
    const dy = y - size / 2;
    const along = (dx * Math.cos(spin) + dy * Math.sin(spin)) / 7.6;
    const across = dy * Math.cos(spin) - dx * Math.sin(spin);
    const half = along < 0 ? 5.4 * Math.sqrt(Math.max(0, 1 - along * along)) : 5.4 * (1 - along);
    if (Math.abs(along) >= 1 || Math.abs(across) > half) {
      return null;
    }
    if (Math.abs(across) > half - 1.2 || along < -0.84) {
      return solid(OUTLINE);
    }
    return solid(shaded(SCALE_SHADES, Math.abs(across) < 0.7 ? 0.95 : across < 0 ? 0.7 : 0.4));
  });
}

const MELT_SHADES: readonly Rgb[] = [
  [88, 34, 122],
  [138, 66, 176],
  [190, 116, 220],
  [240, 200, 255],
];

/** Acidarmure: the body runs down in drips to a rounded puddle at its feet, that draws back up. */
function drawMelt(): DrawnStrip {
  const width = 44;
  const height = 40;
  /** How far the body has run, at each picture. */
  const spills = [0.2, 0.45, 0.75, 1, 1, 1, 0.8, 0.5, 0.2];
  const drips = [-11, -5, 2, 8, 13];
  return drawStrip(width, height, spills.length, (frame) => (x, y) => {
    const spill = spills[frame] ?? 0;
    const dx = x - width / 2;
    const ground = height - 8;
    const ripple = 1 + 0.07 * Math.sin(Math.atan2(y - ground, dx) * 5 + frame);
    const puddle = Math.hypot(dx / (20 * spill), (y - ground) / (6.5 * spill)) * ripple;
    if (puddle < 1) {
      const isShine = Math.hypot((dx + 7 * spill) / 5, (y - ground + 2 * spill) / 1.6) < spill;
      const light = isShine ? 0.95 : puddle > 0.8 ? 0.3 : 0.55;
      return solid(shaded(MELT_SHADES, light), isShine ? 0.9 : 0.65);
    }
    for (const [index, middle] of drips.entries()) {
      const progress = (frame / 4 + noise(index * 3 + 1)) % 1;
      const drop = 5 + progress * (ground - 8);
      const across = Math.abs(dx - middle);
      // Round below, drawn out to a point above.
      const half = y > drop ? 2.4 : 2.4 * Math.max(0, 1 - (drop - y) / 7);
      if (Math.hypot(across / Math.max(0.1, half), y > drop ? (y - drop) / 2.6 : 0) < 1) {
        return solid(shaded(MELT_SHADES, across < 0.9 ? 0.8 : 0.5), 0.8);
      }
    }
    return null;
  });
}

const BLAST_SHADES: readonly Rgb[] = [
  [186, 44, 20],
  [240, 112, 24],
  [255, 190, 48],
  [255, 244, 176],
];

/** Dynamo-Poing's blast: a round ball of fire that opens at once into a ring, and lets the target show. */
function drawRoundBlast(): DrawnStrip {
  const size = 44;
  const rings = [
    [0, 8],
    [0, 13],
    [9, 17],
    [14, 19],
    [17.5, 20],
  ] as const;
  return drawStrip(size, size, rings.length, (frame) => (x, y) => {
    const [inner, outer] = rings[frame] ?? [0, 0];
    const dx = x - size / 2;
    const dy = y - size / 2;
    const angle = Math.atan2(dy, dx);
    // Billows all around its edge, never as far as the picture's own.
    const billow = 0.94 + 0.12 * Math.abs(Math.sin(angle * 3.5 + frame));
    const distance = Math.hypot(dx, dy) / billow;
    if (distance > outer || distance < inner) {
      return null;
    }
    const heat = 1 - (distance - inner) / (outer - inner);
    return solid(shaded(BLAST_SHADES, inner === 0 ? heat * 1.3 : Math.sin(heat * Math.PI)));
  });
}

const CLAY_SHADES: readonly Rgb[] = [
  [140, 58, 40],
  [186, 84, 56],
  [222, 118, 80],
  [246, 166, 120],
];

/** A chunk of Casse-Brique's brick, tumbling. */
function drawBrickChunk(): DrawnStrip {
  const size = 12;
  return drawStrip(size, size, 4, (frame) => (x, y) => {
    const turn = (frame * Math.PI) / 4 + 0.3;
    const dx = x - size / 2;
    const dy = y - size / 2;
    const along = Math.abs(dx * Math.cos(turn) + dy * Math.sin(turn));
    const across = Math.abs(dy * Math.cos(turn) - dx * Math.sin(turn));
    if (along > 4.8 || across > 3) {
      return null;
    }
    if (along > 3.8 || across > 2) {
      return solid(OUTLINE);
    }
    return solid(shaded(CLAY_SHADES, 0.6 - dy / 9));
  });
}

/** Encore's spotlight: a pool of light and a low cone that fades upwards, the Pokémon showing through. */
function drawSpotlight(): DrawnStrip {
  const width = 36;
  const height = 44;
  const floor = 36;
  return drawStrip(width, height, 1, () => (x, y) => {
    const dx = Math.abs(x - width / 2);
    const pool = Math.hypot(dx / 17, (y - floor) / 7);
    const half = 9 + (y / floor) * 8;
    if (pool <= 1) {
      return solid(pool > 0.88 ? [255, 206, 84] : [255, 246, 190], pool > 0.88 ? 0.9 : 0.5);
    }
    if (y > floor || dx > half) {
      return null;
    }
    const isEdge = dx > half - 1.3;
    return solid(isEdge ? [255, 206, 84] : [255, 246, 190], (isEdge ? 0.85 : 0.34) * (y / floor));
  });
}

const GEAR_SHADES: readonly Rgb[] = [
  [96, 108, 128],
  [146, 160, 182],
  [198, 210, 226],
  [246, 250, 255],
];

/** Chgt Vitesse's cog: eight teeth, a hole in its middle, turning by one tooth. */
function drawGear(): DrawnStrip {
  const size = 30;
  const teeth = 8;
  const frames = 6;
  return drawStrip(size, size, frames, (frame) => (x, y) => {
    const dx = x - size / 2;
    const dy = y - size / 2;
    const distance = Math.hypot(dx, dy);
    const turn = (Math.atan2(dy, dx) / (Math.PI * 2)) * teeth + frame / frames;
    const edge = turn - Math.floor(turn) < 0.52 ? 14.4 : 10.6;
    if (distance > edge || distance < 3.6) {
      return null;
    }
    if (distance > edge - 1.3 || distance < 4.9) {
      return solid(OUTLINE);
    }
    const light = 0.55 - (dx + dy) / 34;
    return solid(shaded(GEAR_SHADES, distance > 6.4 && distance < 7.8 ? light - 0.3 : light));
  });
}

/** The strokes of 大 in pixels from its crossing, each a line of points with the half width there. */
type BrushPoint = readonly [x: number, y: number, half: number];
const FIRE_GLYPH_STROKES: readonly (readonly BrushPoint[])[] = [
  // The bar, a little higher on its right, as a brush writes it.
  [
    [-36, 1, 6],
    [0, -1, 7],
    [36, -4, 8],
  ],
  // The trunk, that sweeps down to the left.
  [
    [1, -31, 7],
    [0, 0, 8],
    [-7, 17, 7.5],
    [-19, 31, 7],
    [-35, 41, 4.5],
  ],
  // The leg to the right, wider at its foot.
  [
    [0, 0, 6.5],
    [9, 17, 7.5],
    [20, 31, 8.5],
    [35, 40, 7],
  ],
];
/** Dark red edge, then hotter and hotter towards the heart of a stroke. */
const FIRE_GLYPH_SHADES: readonly (readonly [heat: number, color: Rgb])[] = [
  [6, [255, 255, 236]],
  [4.4, [255, 236, 120]],
  [2.8, [255, 178, 40]],
  [1.3, [246, 104, 20]],
  [0, [186, 30, 16]],
];
/** Frames of the `fire-glyph` strip: the strokes shoot out, burn in a loop, then break up. */
const GLYPH_OPENING_FRAMES = 4;
const GLYPH_BURNING_FRAMES = 6;
const GLYPH_DYING_FRAMES = 4;

/** Smooth noise in 0..1 on a grid of 1, that repeats every `period` downwards. */
function flicker(x: number, y: number, period: number): number {
  const column = Math.floor(x);
  const row = Math.floor(y);
  const ease = (value: number): number => value * value * (3 - 2 * value);
  const [across, down] = [ease(x - column), ease(y - row)];
  const at = (stepX: number, stepY: number): number =>
    noise((column + stepX) * 17 + ((((row + stepY) % period) + period) % period) * 3.7);
  const top = at(0, 0) + (at(1, 0) - at(0, 0)) * across;
  const bottom = at(0, 1) + (at(1, 1) - at(0, 1)) * across;
  return top + (bottom - top) * down;
}

/** How deep inside the strokes a point is, in pixels; negative outside. */
function depthInGlyph(x: number, y: number, opening: number): number {
  let depth = Number.NEGATIVE_INFINITY;
  for (const stroke of FIRE_GLYPH_STROKES) {
    stroke.slice(1).forEach(([toX, toY, toHalf], index) => {
      const [fromX, fromY, fromHalf] = stroke[index] ?? [toX, toY, toHalf];
      const [runX, runY] = [(toX - fromX) * opening, (toY - fromY) * opening];
      const along = clamp(
        ((x - fromX * opening) * runX + (y - fromY * opening) * runY) / (runX ** 2 + runY ** 2),
      );
      const distance = Math.hypot(
        x - fromX * opening - runX * along,
        y - fromY * opening - runY * along,
      );
      depth = Math.max(depth, fromHalf + (toHalf - fromHalf) * along - distance);
    });
  }
  return depth;
}

/** Déflagration's 大, written in fire: flames lick up from every stroke, its shape stays clean. */
function drawFireGlyph(): DrawnStrip {
  const size = 104;
  const crossing = { x: size / 2, y: 56 };
  const tongue = 20;
  const period = 6;
  const frames = GLYPH_OPENING_FRAMES + GLYPH_BURNING_FRAMES + GLYPH_DYING_FRAMES;
  return drawStrip(size, size, frames, (frame) => {
    const opening = Math.min(1, 0.3 + (frame / GLYPH_OPENING_FRAMES) * 0.7);
    const dying = Math.max(0, frame - GLYPH_OPENING_FRAMES - GLYPH_BURNING_FRAMES + 1);
    const rise = (frame / GLYPH_BURNING_FRAMES) * period;
    return (column, row) => {
      const x = column - crossing.x;
      const y = row - crossing.y;
      // The hottest of what burns here and of the flames that rise from below.
      let heat = Number.NEGATIVE_INFINITY;
      for (let below = 0; below <= tongue; below += 1) {
        const cooling = 0.16 + flicker(x / 4.5, (y + below) / 12 + rise, period) ** 2 * 2.2;
        const sway = (flicker(x / 9 + 20, y / 7 + rise, period) - 0.5) * (2 + below * 0.45);
        heat = Math.max(heat, depthInGlyph(x + sway, y + below, opening) - below * cooling);
      }
      heat -= dying * (0.6 + flicker(x / 6 + 40, y / 7 + rise, period) * 3.4);
      const shade = FIRE_GLYPH_SHADES.find(([from]) => heat >= from);
      return shade ? solid(shade[1]) : null;
    };
  });
}

const IVORY_SHADES: readonly Rgb[] = [
  [170, 160, 150],
  [226, 218, 200],
  [255, 252, 240],
];
const BLOOD: Rgb = [204, 28, 44];

/** Two fangs, their tips down; `stain` climbs from the tip: the blood they drink, the venom they give. */
export function drawFangs(stain: Rgb): DrawnStrip {
  const width = 26;
  const height = 22;
  const frames = 5;
  return drawStrip(width, height, frames, (frame) => (x, y) => {
    const along = y / height;
    const fromMiddle = Math.abs(x - width / 2);
    // Each fang leans in towards the other at its tip.
    const across = fromMiddle - (8.2 - along * along * 3.4);
    const half = 4.2 * (1 - along) ** 0.75 + 0.4;
    if (Math.abs(across) > half) {
      return null;
    }
    if (Math.abs(across) > half - 1 || y < 1) {
      return solid(OUTLINE);
    }
    const isDrinking = along > 1 - (frame / (frames - 1)) * 0.6;
    return solid(isDrinking ? stain : shaded(IVORY_SHADES, 0.75 - across / 8));
  });
}

const GLASS_SHADES: readonly Rgb[] = [
  [196, 196, 210],
  [232, 232, 240],
  [255, 255, 255],
];

/** Splinters of a broken screen, a different one on each picture. */
function drawGlassShards(): DrawnStrip {
  const size = 14;
  const frames = 6;
  return drawStrip(size, size, frames, (frame) => (x, y) => {
    const spin = noise(frame + 3) * Math.PI * 2;
    const dx = x - size / 2;
    const dy = y - size / 2;
    const along = dx * Math.cos(spin) + dy * Math.sin(spin);
    const across = dy * Math.cos(spin) - dx * Math.sin(spin);
    // A lopsided triangle.
    const half = ((6 - along) / 12) * (3 + noise(frame) * 2.5);
    if (Math.abs(along) > 6 || Math.abs(across) > half) {
      return null;
    }
    return solid(shaded(GLASS_SHADES, across > 0 ? 0.9 : 0.3 + noise(frame + 9) * 0.3));
  });
}

const HOOF_SHADES: readonly Rgb[] = [
  [96, 110, 138],
  [158, 174, 202],
  [236, 244, 255],
];

/** Cavalerie Lourde's mark: a horseshoe, open at the bottom, with its nail holes. */
function drawHoof(): DrawnStrip {
  const size = 32;
  return drawStrip(size, size, 1, () => (x, y) => {
    const dx = x - size / 2;
    const dy = y - 14;
    const bend = dy < 0 ? Math.hypot(dx, dy * 1.05) : Math.abs(dx) + dy * 0.18;
    if (bend > 13 || bend < 5.6 || y > 29) {
      return null;
    }
    if (bend > 11.7 || bend < 6.9 || y > 27.8) {
      return solid(OUTLINE);
    }
    const isNail = [-0.45, 0.3, 1].some(
      (nail) => Math.hypot(Math.abs(dx) - Math.cos(nail) * 9.3, -dy - Math.sin(nail) * 9.3) < 1.1,
    );
    return solid(isNail ? OUTLINE : shaded(HOOF_SHADES, 0.62 - dy / 40 - dx / 50));
  });
}

const SEA_SHADES: readonly Rgb[] = [
  [28, 62, 140],
  [48, 104, 196],
  [96, 160, 236],
];
const LAND_SHADES: readonly Rgb[] = [
  [44, 104, 48],
  [86, 156, 66],
  [150, 206, 98],
];

/** Frappe Atlas's globe, seas and lands turning. */
function drawGlobe(): DrawnStrip {
  const size = 48;
  const frames = 8;
  const radius = 22.5;
  return drawStrip(size, size, frames, (frame) => (x, y) => {
    const dx = (x - size / 2) / radius;
    const dy = (y - size / 2) / radius;
    const distance = Math.hypot(dx, dy);
    if (distance > 1) {
      return null;
    }
    if (distance > 0.94) {
      return solid(OUTLINE);
    }
    const longitude =
      Math.atan2(dx, Math.sqrt(1 - distance * distance)) + (frame / frames) * Math.PI * 2;
    const isLand =
      Math.sin(longitude * 2 + dy * 2.2) + 0.7 * Math.sin(longitude * 3 - dy * 4 + 1) > 0.45;
    const light = 0.62 - dx * 0.35 - dy * 0.4;
    if (Math.abs(dy) > 0.84) {
      return solid(WHITE);
    }
    return solid(shaded(isLand ? LAND_SHADES : SEA_SHADES, light));
  });
}

const BUBBLE_RIM: Rgb = [104, 168, 226];
const BUBBLE_SKIN: Rgb = [200, 232, 255];

/** The bubble at a sleeper's nose, then its burst. */
function drawNoseBubble(): DrawnStrip {
  const size = 28;
  return drawStrip(size, size, 2, (frame) => (x, y) => {
    const dx = x - size / 2;
    const dy = y - size / 2;
    const distance = Math.hypot(dx, dy);
    if (frame === 1) {
      const spoke = Math.abs(((Math.atan2(dy, dx) / Math.PI) * 4 + 8.5) % 1) - 0.5;
      return distance > 7 && distance < 13 && Math.abs(spoke) * distance < 1.3
        ? solid(BUBBLE_RIM)
        : null;
    }
    if (distance > 12.5) {
      return null;
    }
    if (distance > 11) {
      return solid(BUBBLE_RIM);
    }
    return Math.hypot(dx + 4, dy + 4.5) < 2.6 ? solid(WHITE) : solid(BUBBLE_SKIN, 0.55);
  });
}

/** Sheet entry key → its pictures, among the strips of `build-move-effects.ts`. */
export const DRAWN_MOVE_STRIPS: Readonly<Record<string, () => DrawnStrip>> = {
  "dragon-gash": () =>
    drawGash({
      cuts: [
        [-11, 0.36],
        [0, 0.44],
        [11, 0.36],
      ],
      width: 4.6,
      glow: [90, 200, 255],
      rim: [86, 60, 220],
    }),
  "brick-chunk": drawBrickChunk,
  drill: drawDrill,
  "fire-glyph": drawFireGlyph,
  fangs: () => drawFangs(BLOOD),
  "glass-shard": drawGlassShards,
  globe: drawGlobe,
  hoof: drawHoof,
  "nose-bubble": drawNoseBubble,
  fist: () => drawStrip(FIST_SIZE, FIST_SIZE, 1, () => fistPainter(GLOVE_SHADES)),
  "dragon-scale": drawDragonScale,
  "garbage-ball": drawGarbageBall,
  gear: drawGear,
  "heat-wave": drawHeatWave,
  horn: drawHorn,
  "leaf-cut": () =>
    drawGash({ cuts: [[0, 0.48]], width: 7, glow: [178, 246, 96], rim: [40, 150, 56] }),
  melt: drawMelt,
  "razor-leaf": drawRazorLeaf,
  "round-blast": drawRoundBlast,
  rubbish: drawRubbish,
  "sludge-crest": drawSludgeCrest,
  snowflake: drawSnowflakes,
  spotlight: drawSpotlight,
  sprout: drawSprout,
  twister: drawTwister,
  vine: drawVine,
};
