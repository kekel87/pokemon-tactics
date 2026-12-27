/**
 * Pictures of the eleventh lot of dedicated effects (plan 323), drawn here from scratch like those of
 * `move-effect-art.ts`: no picture of the games is copied.
 */
import {
  clamp,
  type DrawnStrip,
  drawFangs,
  drawGash,
  drawStrip,
  FIST_SIZE,
  fistPainter,
  noise,
  OUTLINE,
  type Rgb,
  shaded,
  solid,
  WHITE,
} from "./move-effect-art.js";

type Point = readonly [number, number];

/** The nearest point of a broken line: how far it is, and how far along the line's length (0..1). */
function nearestOn(path: readonly Point[], x: number, y: number): { distance: number; at: number } {
  let best = { distance: Number.POSITIVE_INFINITY, at: 0 };
  let travelled = 0;
  path.slice(1).forEach(([toX, toY], index) => {
    const [fromX, fromY] = path[index] ?? [toX, toY];
    const [runX, runY] = [toX - fromX, toY - fromY];
    const length = Math.hypot(runX, runY);
    const along = clamp(((x - fromX) * runX + (y - fromY) * runY) / length ** 2);
    const distance = Math.hypot(x - fromX - runX * along, y - fromY - runY * along);
    if (distance < best.distance) {
      best = { distance, at: travelled + along * length };
    }
    travelled += length;
  });
  return { distance: best.distance, at: best.at / travelled };
}

/** Points along a curve given by its position at 0..1. */
function curve(steps: number, at: (progress: number) => Point): readonly Point[] {
  return Array.from({ length: steps + 1 }, (_, step) => at(step / steps));
}

/** How far outside a round-ended stroke a point is; negative inside. */
function capsule(x: number, y: number, from: Point, to: Point, half: number): number {
  return nearestOn([from, to], x, y).distance - half;
}

const ENAMEL_SHADES: readonly Rgb[] = [
  [196, 178, 150],
  [240, 228, 200],
  [255, 252, 238],
];

/** Croc de Mort: a rodent's two flat front teeth, their edge down. */
function drawIncisors(): DrawnStrip {
  const width = 30;
  const height = 26;
  return drawStrip(width, height, 1, () => (x, y) => {
    const fromMiddle = Math.abs(x - width / 2);
    // Each tooth is a tall block, a little wider at its cutting edge, its corners rounded.
    const half = 5.4 + (y / height) * 1.2;
    const outX = Math.max(0, Math.abs(fromMiddle - 7) - half + 3);
    const outY = Math.max(0, Math.abs(y - height / 2) - height / 2 + 3.5);
    const outside = Math.hypot(outX, outY) - 3;
    if (outside > 0) {
      return null;
    }
    return solid(
      outside > -1.2 ? OUTLINE : shaded(ENAMEL_SHADES, 0.35 + y / 40 - (fromMiddle - 7) / 20),
    );
  });
}

/** Grincement: a jagged streak of sound, shivering. */
function drawShriek(): DrawnStrip {
  const width = 24;
  const height = 48;
  const frames = 4;
  return drawStrip(width, height, frames, (frame) => (x, y) => {
    const saw = Math.abs((((y + frame * 3) / 12) % 1) - 0.5) * 4 - 1;
    const swing = 7.5 * Math.min(1, y / 10, (height - y) / 10);
    const across = Math.abs(x - width / 2 - saw * swing) * 0.6;
    if (across > 2.6) {
      return null;
    }
    return solid(across < 1.2 ? WHITE : across < 1.9 ? [226, 196, 255] : [104, 66, 150]);
  });
}

/** Riposte: a blow's course that comes in, turns round and goes back where it came from. */
function drawRiposteArrow(): DrawnStrip {
  const size = 48;
  const frames = 8;
  const course: readonly Point[] = [
    [46, 12],
    [22, 12],
    ...curve(10, (progress) => [
      20 - Math.sin(progress * Math.PI) * 13,
      24 - Math.cos(progress * Math.PI) * 12,
    ]),
    [34, 36],
  ];
  return drawStrip(size, size, frames, (frame) => {
    const drawn = clamp((frame + 1) / 5);
    const gone = clamp((frame - 4) / 4) * 0.7;
    return (x, y) => {
      if (drawn === 1) {
        // The head, pointing back right.
        const reach = (46 - x) / 13;
        const across = Math.abs(y - 36) / 10.5;
        if (reach > 0 && reach < 1 && across < reach) {
          return solid(across > reach - 0.16 || reach > 0.9 ? OUTLINE : [255, 176, 64]);
        }
      }
      const { distance, at } = nearestOn(course, x, y);
      if (at > drawn || at < gone) {
        return null;
      }
      const half = 1.6 + at * 3.4;
      if (distance > half) {
        return null;
      }
      return solid(
        distance > half - 1.1 ? OUTLINE : distance < half * 0.4 ? [255, 236, 160] : [255, 160, 52],
      );
    };
  });
}

const PALM_SHADES: readonly Rgb[] = [
  [206, 140, 96],
  [246, 196, 148],
  [255, 232, 200],
];

/** Bluff: an open hand, thumb on its right, ready to clap. */
function drawPalm(): DrawnStrip {
  const width = 30;
  const height = 34;
  return drawStrip(width, height, 1, () => (x, y) => {
    const outside = Math.min(
      capsule(x, y, [9, 22], [18, 22], 7.5),
      capsule(x, y, [5.5, 18], [4, 8], 2.8),
      capsule(x, y, [10.5, 16], [10, 4.4], 3),
      capsule(x, y, [16, 16], [16.5, 4.4], 3),
      capsule(x, y, [21, 18], [22.4, 8], 2.8),
      capsule(x, y, [20, 26], [26, 19], 2.9),
    );
    if (outside > 0) {
      return null;
    }
    return solid(outside > -1.2 ? OUTLINE : shaded(PALM_SHADES, 0.95 - y / 42));
  });
}

/** Aurore: half a sun over the horizon, its rays turning; it comes up, shines, then pales. */
function drawDawn(): DrawnStrip {
  const width = 88;
  const height = 46;
  const frames = 12;
  const rays = 11;
  return drawStrip(width, height, frames, (frame) => {
    const risen = clamp((frame + 1) / 5);
    const paling = clamp((frame - 8) / 4);
    const centreY = height + (1 - risen) * 14;
    return (x, y) => {
      const [dx, dy] = [x - width / 2, centreY - y];
      const distance = Math.hypot(dx, dy);
      const disc = 15;
      if (distance < disc) {
        const color: Rgb =
          distance < 8 ? [255, 252, 214] : distance < 12.5 ? [255, 226, 110] : [255, 176, 60];
        return solid(color, 1 - paling * 0.8);
      }
      if (dy < 1) {
        return null;
      }
      const turn = (Math.atan2(dy, dx) / Math.PI) * rays + frame * 0.12;
      const isLong = Math.floor(turn) % 2 === 0;
      const reach = (isLong ? 42 : 31) * risen;
      const beside = Math.abs(turn - Math.floor(turn) - 0.5) * 2;
      const along = (distance - disc - 2) / (reach - disc - 2);
      if (along < 0 || along > 1 || beside > 0.62 - along * 0.3) {
        return null;
      }
      return solid(isLong ? [255, 214, 92] : [255, 170, 84], (1 - along * 0.6) * (1 - paling));
    };
  });
}

/** Acrobatie: a swift curve through the air, bright at its head, its tail thinning out. */
function drawSwoop(): DrawnStrip {
  const size = 56;
  const frames = 7;
  const course = curve(24, (progress) => {
    const angle = -0.35 * Math.PI + progress * 1.35 * Math.PI;
    return [size / 2 + Math.cos(angle) * 23, size / 2 + Math.sin(angle) * 17];
  });
  return drawStrip(size, size, frames, (frame) => {
    const head = clamp((frame + 1) / 4.5);
    const tail = clamp((frame - 2.4) / 4.6);
    return (x, y) => {
      const { distance, at } = nearestOn(course, x, y);
      if (at > head || at < tail) {
        return null;
      }
      const half = 0.6 + 4.2 * ((at - tail) / Math.max(0.01, head - tail)) ** 1.4;
      if (distance > half) {
        return null;
      }
      return solid(
        distance < half * 0.45 ? WHITE : distance < half * 0.78 ? [190, 226, 255] : [98, 142, 226],
      );
    };
  });
}

const PLUME_SHADES: readonly Rgb[] = [
  [128, 158, 214],
  [190, 212, 244],
  [236, 244, 255],
  [255, 255, 255],
];

/** Double Volée: one spread wing, its shoulder at the top left and its feathers fanning down. */
function drawWing(): DrawnStrip {
  const width = 58;
  const height = 46;
  const plumes = 7;
  return drawStrip(width, height, 1, () => (x, y) => {
    let best: { outside: number; plume: number; at: number } | null = null;
    for (let plume = 0; plume < plumes; plume += 1) {
      const spread = plume / (plumes - 1);
      const angle = 0.04 + spread * 1.38;
      const length = 45 - spread * 19;
      const root: Point = [4 + (1 - spread) * 5, 6 + spread * 3];
      const tip: Point = [root[0] + Math.cos(angle) * length, root[1] + Math.sin(angle) * length];
      const { distance, at } = nearestOn([root, tip], x, y);
      const outside = distance - (2.3 + 2.1 * Math.sin(at * Math.PI * 0.9));
      // The upper plume lies over the ones below it.
      if (outside < 0 && best === null) {
        best = { outside, plume, at };
      }
    }
    if (best === null) {
      return null;
    }
    const light = 0.95 - best.at * 0.3 - (best.plume / plumes) * 0.35;
    return solid(best.outside > -1 ? [72, 92, 150] : shaded(PLUME_SHADES, light));
  });
}

/** Éclats Glace: a long splinter of ice, its point down, cut in facets. */
function drawFrostDart(): DrawnStrip {
  const width = 14;
  const height = 34;
  return drawStrip(width, height, 1, () => (x, y) => {
    const along = y / height;
    const half =
      along < 0.24 ? 1.5 + (along / 0.24) * 4.6 : 6.1 * (1 - (along - 0.24) / 0.76) + 0.4;
    const across = x - width / 2;
    if (Math.abs(across) > half) {
      return null;
    }
    if (Math.abs(across) > half - 1.1) {
      return solid([58, 118, 206]);
    }
    return solid(across < -0.8 ? WHITE : across < 1 ? [190, 238, 255] : [122, 196, 250]);
  });
}

/** Coupe Psycho: a crescent blade flying edge down, its light running from horn to horn. */
function drawPsychoBlade(): DrawnStrip {
  const width = 56;
  const height = 28;
  const frames = 4;
  return drawStrip(width, height, frames, (frame) => (x, y) => {
    const dx = (x - width / 2) / (width / 2);
    const edge = height - 2 - dx * dx * 22;
    const thick = 13 * (1 - dx * dx) ** 0.8;
    const depth = (edge - y) / Math.max(0.1, thick);
    if (depth < 0 || depth > 1) {
      return null;
    }
    const shine = Math.abs(dx - (frame / (frames - 1)) * 1.6 + 0.8) < 0.16;
    if (depth < 0.22 || shine) {
      return solid(WHITE);
    }
    return depth < 0.55 ? solid([255, 150, 236]) : solid([206, 76, 224], 1 - (depth - 0.55) * 1.5);
  });
}

/** Danse Éveil: a ribbon twirled round, in greys that the dancer's type tints. */
function drawRibbon(): DrawnStrip {
  const size = 56;
  const frames = 8;
  return drawStrip(size, size, frames, (frame) => {
    const turn = (frame / frames) * Math.PI * 2;
    const course = curve(30, (progress) => {
      const angle = turn + progress * Math.PI * 2.1;
      const reach = 25 - progress * 17;
      const wave = Math.sin(progress * 16) * 2;
      return [
        size / 2 + Math.cos(angle) * (reach + wave),
        size / 2 + Math.sin(angle) * (reach + wave) * 0.72,
      ];
    });
    return (x, y) => {
      const { distance, at } = nearestOn(course, x, y);
      const half = 0.8 + 2.9 * Math.sin((1 - at) * Math.PI * 0.75 + 0.3);
      if (distance > half) {
        return null;
      }
      // The ribbon shows one face, then the other.
      const isBack = Math.sin(at * 16) < 0;
      return solid(distance > half - 0.9 ? [150, 150, 158] : isBack ? [206, 206, 214] : WHITE);
    };
  });
}

const CLUB_SHADES: readonly Rgb[] = [
  [92, 58, 34],
  [140, 92, 50],
  [186, 130, 74],
  [224, 176, 112],
];
const IVY_SHADES: readonly Rgb[] = [
  [30, 92, 44],
  [66, 158, 60],
  [150, 222, 92],
];
/** The club's lean at each picture, from upright, in degrees. */
const CLUB_SWING = [-34, -26, 8, 58, 92, 96, 94] as const;

/** Massue Liane: a club wound with ivy, swung down to the right from its handle. */
function drawIvyClub(): DrawnStrip {
  const size = 100;
  const grip: Point = [36, 68];
  const length = 56;
  return drawStrip(size, size, CLUB_SWING.length, (frame) => {
    const lean = ((CLUB_SWING[frame] ?? 0) * Math.PI) / 180;
    const before = ((CLUB_SWING[frame - 1] ?? CLUB_SWING[0]) * Math.PI) / 180;
    return (x, y) => {
      const [dx, dy] = [x - grip[0], y - grip[1]];
      const along = (dx * Math.sin(lean) - dy * Math.cos(lean)) / length;
      const across = dx * Math.cos(lean) + dy * Math.sin(lean);
      const swell = clamp((along - 0.3) / 0.45);
      const cap = along > 0.86 ? Math.sqrt(Math.max(0, 1 - ((along - 0.86) / 0.14) ** 2)) : 1;
      const half = (2.8 + swell * 8) * cap;
      if (along >= 0 && along <= 1 && Math.abs(across) <= half) {
        if (Math.abs(across) > half - 1.2) {
          return solid(OUTLINE);
        }
        const vine = Math.abs(across - Math.sin(along * 17) * half) < 2.1;
        const light = 0.6 - (across / half) * 0.4;
        return solid(vine ? shaded(IVY_SHADES, light + 0.15) : shaded(CLUB_SHADES, light));
      }
      // The sweep it leaves behind.
      const angle = Math.atan2(dx, -dy);
      const reach = Math.hypot(dx, dy) / length;
      const swept = (angle - before) / Math.max(0.01, lean - before);
      return lean - before > 0.3 && swept > 0 && swept < 1 && reach > 0.62 && reach < 1
        ? solid([222, 255, 190], 0.7 * swept)
        : null;
    };
  });
}

const BONE_SHADES: readonly Rgb[] = [
  [184, 164, 130],
  [232, 220, 190],
  [255, 252, 236],
];

/** Osmerang: a thick bone spinning on itself, half a turn over the strip. */
function drawSpinningBone(): DrawnStrip {
  const size = 40;
  const frames = 8;
  return drawStrip(size, size, frames, (frame) => (x, y) => {
    const spin = (frame / frames) * Math.PI;
    const [dx, dy] = [x - size / 2, y - size / 2];
    const along = dx * Math.cos(spin) + dy * Math.sin(spin);
    const across = dy * Math.cos(spin) - dx * Math.sin(spin);
    const knob = Math.hypot(Math.abs(along) - 13.5, Math.abs(across) - 3.4) - 4.7;
    const shaft = Math.max(Math.abs(along) - 13, Math.abs(across) - 3.1);
    const outside = Math.min(knob, shaft);
    if (outside > 0) {
      return null;
    }
    return solid(outside > -1.2 ? OUTLINE : shaded(BONE_SHADES, 0.62 - dy / 22));
  });
}

/** Gyroballe: bands of steel light whirling round a body, near side and far side. */
function drawGyroSpin(): DrawnStrip {
  const width = 72;
  const height = 56;
  const frames = 8;
  const bands = [
    { y: 13, reach: 22, lean: 0.12 },
    { y: 28, reach: 33, lean: -0.08 },
    { y: 43, reach: 24, lean: 0.1 },
  ];
  return drawStrip(width, height, frames, (frame) => (x, y) => {
    for (const [index, band] of bands.entries()) {
      const dx = x - width / 2;
      const dy = (y - band.y - dx * band.lean) / 0.3;
      const distance = Math.abs(Math.hypot(dx, dy) - band.reach);
      const angle = Math.atan2(dy, dx) / (Math.PI * 2);
      // Two heads chase each other round every band, each dragging its tail.
      const behind = (((angle * 2 - (frame / frames) * 2 - index * 0.37) % 1) + 1) % 1;
      const half = 0.8 + 3.4 * behind ** 1.5;
      if (behind > 0.18 && distance < half) {
        const color: Rgb =
          distance < half * 0.4 ? WHITE : behind > 0.6 ? [196, 214, 236] : [122, 146, 184];
        return solid(color, 0.35 + behind * 0.65);
      }
    }
    return null;
  });
}

const SHELL_SHADES: readonly Rgb[] = [
  [134, 24, 28],
  [196, 44, 36],
  [236, 84, 52],
  [255, 150, 104],
];

/** Pince-Masse: a crab's huge pincer, its mouth down: open, closing, shut on its saw teeth. */
function drawCrabClaw(): DrawnStrip {
  const size = 56;
  const middle = size / 2;
  const frames = 3;
  return drawStrip(size, size, frames, (frame) => {
    const gape = [1, 0.6, 0.25][frame] ?? 0;
    const finger = (side: number, thickness: number): ((x: number, y: number) => number) => {
      const course = curve(14, (progress) => [
        middle + side * (7 + Math.sin(progress * 2.7) * (5 + gape * 9) - progress * (5 - gape * 4)),
        19 + progress * 33,
      ]);
      return (x, y) => {
        const { distance, at } = nearestOn(course, x, y);
        // Teeth along the inner edge only.
        const isInner = (x - middle) * side < 7 + Math.sin(at * 2.7) * (5 + gape * 9);
        const tooth = isInner && at > 0.2 ? Math.abs(((at * 6) % 1) - 0.5) * 3 : 0;
        return distance - (thickness * (1 - at) ** 0.6 + 0.8 + tooth * (1 - at));
      };
    };
    const [big, small] = [finger(-1, 7.6), finger(1, 5.4)];
    return (x, y) => {
      const wrist = capsule(x, y, [middle, 2], [middle, 6], 5);
      const palm = Math.hypot((x - middle) / 1.35, y - 15) - 9;
      const hinge = Math.abs(Math.hypot(x - middle - 9, y - 20) - 4);
      const outside = Math.min(wrist, palm, big(x, y), small(x, y));
      if (outside > 0) {
        return null;
      }
      return solid(
        outside > -1.3 || (hinge < 0.6 && y > 17)
          ? OUTLINE
          : shaded(SHELL_SHADES, 0.74 - (x - middle) / 44 - (y - 18) / 90),
      );
    };
  });
}

const GAITER_SHADES: readonly Rgb[] = [
  [150, 66, 30],
  [214, 108, 46],
  [250, 156, 76],
  [255, 214, 150],
];

/** Pied Voltige: a leg stretched out for the kick, its heel first, pointing down. */
function drawDiveKick(): DrawnStrip {
  const width = 34;
  const height = 48;
  return drawStrip(width, height, 1, () => (x, y) => {
    const leg = capsule(x, y, [13, -4], [13, 32], 6 - (y / height) * 1.6);
    const foot = Math.min(
      capsule(x, y, [12, 38], [25, 40], 5.6),
      capsule(x, y, [12, 36], [12, 40], 6),
    );
    const outside = Math.min(leg, foot);
    if (outside > 0) {
      return null;
    }
    const isAnkle = Math.abs(y - 31) < 0.8;
    return solid(
      outside > -1.3 || isAnkle ? OUTLINE : shaded(GAITER_SHADES, 0.8 - x / 60 - y / 140),
    );
  });
}

/** Mur Lumière: a curved wall of golden cells that light up from the ground, shine, then go out. */
function drawLightCells(): DrawnStrip {
  const width = 72;
  const height = 64;
  const frames = 12;
  const cell = 7;
  return drawStrip(width, height, frames, (frame) => (x, y) => {
    const dome = Math.hypot((x - width / 2) / 35, (height - y) / 62);
    if (dome > 1) {
      return null;
    }
    // The nearest centre of a honeycomb, and how close its border is.
    const rowHeight = cell * 1.5;
    let nearest = { distance: Number.POSITIVE_INFINITY, x: 0, y: 0 };
    let second = Number.POSITIVE_INFINITY;
    const near = Math.round(y / rowHeight);
    for (let row = near - 1; row <= near + 1; row += 1) {
      const shift = row % 2 === 0 ? 0 : (cell * Math.sqrt(3)) / 2;
      const column = Math.round((x - shift) / (cell * Math.sqrt(3)));
      for (let step = column - 1; step <= column + 1; step += 1) {
        const center = { x: step * cell * Math.sqrt(3) + shift, y: row * rowHeight };
        const distance = Math.hypot(x - center.x, y - center.y);
        if (distance < nearest.distance) {
          second = nearest.distance;
          nearest = { distance, ...center };
        } else {
          second = Math.min(second, distance);
        }
      }
    }
    const stray = noise(nearest.x * 1.7 + nearest.y * 3.1);
    const litAt = ((height - nearest.y) / height) * 4 + stray;
    const outAt = 8 + stray * 3.4;
    if (frame < litAt - 0.6 || frame > outAt) {
      return null;
    }
    const isBorder = second - nearest.distance < 2.2;
    const sweep = Math.abs(nearest.x + nearest.y * 0.5 - (frame - 4) * 22) < 11;
    if (isBorder) {
      return solid([255, 232, 130], 0.95);
    }
    return sweep || frame < litAt + 0.6
      ? solid([255, 252, 220], 0.55)
      : solid([255, 212, 84], 0.12 + stray * 0.14);
  });
}

/** Vent Glace: a stroke of cold wind running down the picture and curling up at its end. */
function drawColdBreeze(): DrawnStrip {
  const width = 28;
  const height = 60;
  const frames = 8;
  const main: readonly Point[] = [
    [11, 1],
    [10, 20],
    [11, 40],
    ...curve(12, (progress) => [
      18 - Math.cos(progress * 4.9) * 7 * (1 - progress * 0.45),
      44 + Math.sin(progress * 4.9) * 8 * (1 - progress * 0.45),
    ]),
  ];
  const side: readonly Point[] = [
    [20, 6],
    [19, 18],
    [20, 30],
  ];
  return drawStrip(width, height, frames, (frame) => {
    const head = clamp((frame + 1) / 5);
    const tail = clamp((frame - 2.5) / 5.5);
    return (x, y) => {
      for (const [path, wide] of [
        [main, 3.4],
        [side, 2],
      ] as const) {
        const { distance, at } = nearestOn(path, x, y);
        const half = wide * Math.sin(clamp((at - tail) / Math.max(0.01, head - tail)) * 2.6) ** 0.5;
        if (at >= tail && at <= head && distance < half) {
          return solid(distance < half * 0.5 ? WHITE : [138, 206, 250]);
        }
      }
      return null;
    };
  });
}

/** Feu Sacré: a holy flame, white at heart, gold, then rose and violet at its edge; it loops. */
function drawSacredFlame(): DrawnStrip {
  const width = 28;
  const height = 44;
  const frames = 8;
  return drawStrip(width, height, frames, (frame) => (x, y) => {
    const beat = (frame / frames) * Math.PI * 2;
    const up = (height - y) / height;
    const sway = Math.sin(beat - up * 5) * 3.6 * up;
    const across = Math.abs(x - width / 2 - sway);
    const lick = 1 + 0.1 * Math.sin(beat * 2 + up * 11);
    const half =
      12.5 * lick * Math.sin(Math.min(1, up * 3.4 + 0.25) * (Math.PI / 2)) * (1 - up) ** 0.75;
    const heat = 1 - across / Math.max(0.1, half);
    if (heat < 0) {
      return null;
    }
    const color: Rgb =
      heat > 0.7 - up * 0.1
        ? [255, 255, 236]
        : heat > 0.42
          ? [255, 222, 104]
          : heat > 0.2
            ? [255, 138, 110]
            : [186, 92, 220];
    return solid(color);
  });
}

const STEEL_SHADES: readonly Rgb[] = [
  [78, 98, 140],
  [130, 154, 196],
  [186, 206, 234],
  [240, 248, 255],
];

/** Poing Météore: a fist of steel falling like a meteor, its blue and gold tail above it. */
function drawMeteorFist(): DrawnStrip {
  const width = 48;
  const height = 96;
  const frames = 4;
  const fist = fistPainter(STEEL_SHADES);
  const center: Point = [width / 2, height - FIST_SIZE / 2 - 3];
  return drawStrip(width, height, frames, (frame) => (x, y) => {
    const knuckles = fist(x - center[0] + FIST_SIZE / 2, y - center[1] + FIST_SIZE / 2);
    if (knuckles) {
      return knuckles;
    }
    const up = (center[1] - y) / center[1];
    const below = Math.hypot(x - center[0], y - center[1]);
    const flutter = Math.sin(y / 5 + frame * 1.9 + x * 0.35) * 2.4 * clamp(up + 0.3);
    const half = y > center[1] ? 0 : 21 * (1 - up) ** 0.8;
    const heat = Math.max(
      1 - Math.abs(x - center[0] + flutter) / Math.max(0.1, half),
      1 - below / 21,
    );
    if (heat < 0.04) {
      return null;
    }
    const color: Rgb =
      heat > 0.62
        ? [255, 252, 220]
        : heat > 0.4
          ? [255, 220, 110]
          : heat > 0.2
            ? [110, 186, 255]
            : [58, 96, 220];
    return solid(color, 1 - clamp(up) * 0.45);
  });
}

/** Poing Météore's stars: five points, gold. */
function drawGoldStar(): DrawnStrip {
  const size = 20;
  return drawStrip(size, size, 1, () => (x, y) => {
    const [dx, dy] = [x - size / 2, y - size / 2 - 0.6];
    const fifth = (Math.PI * 2) / 5;
    const angle = Math.atan2(dx, -dy) + Math.PI * 2;
    const beside = Math.abs((angle % fifth) - fifth / 2) / (fifth / 2);
    const reach = 4.6 + 5 * beside ** 1.5;
    const distance = Math.hypot(dx, dy);
    if (distance > reach) {
      return null;
    }
    return solid(
      distance > reach - 1.3 ? [186, 104, 24] : distance < 3.2 ? [255, 252, 210] : [255, 216, 76],
    );
  });
}

/** Sheet entry key → its pictures, among the strips of `build-move-effects.ts`. */
export const DRAWN_FAMILIAR_STRIPS: Readonly<Record<string, () => DrawnStrip>> = {
  "chop-gash": () =>
    drawGash({ cuts: [[0, 0.5]], width: 8, glow: [255, 206, 110], rim: [206, 78, 30] }),
  "cold-breeze": drawColdBreeze,
  "crab-claw": drawCrabClaw,
  dawn: drawDawn,
  "dive-kick": drawDiveKick,
  "frost-dart": drawFrostDart,
  "fury-gash": () =>
    drawGash({
      cuts: [
        [-10, 0.34],
        [0, 0.42],
        [10, 0.34],
      ],
      width: 3.4,
      glow: [255, 238, 186],
      rim: [166, 96, 52],
    }),
  "gold-star": drawGoldStar,
  "gyro-spin": drawGyroSpin,
  incisors: drawIncisors,
  "ivy-club": drawIvyClub,
  "light-cells": drawLightCells,
  "meteor-fist": drawMeteorFist,
  palm: drawPalm,
  "psycho-blade": drawPsychoBlade,
  "psycho-gash": () =>
    drawGash({ cuts: [[0, 0.5]], width: 6.5, glow: [255, 150, 236], rim: [158, 48, 206] }),
  ribbon: drawRibbon,
  "riposte-arrow": drawRiposteArrow,
  "sacred-flame": drawSacredFlame,
  shriek: drawShriek,
  "spinning-bone": drawSpinningBone,
  swoop: drawSwoop,
  "venom-fangs": () => drawFangs([176, 72, 220]),
  wing: drawWing,
};
