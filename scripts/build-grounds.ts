/**
 * Draws the grounds of our own: `terrain-3d/<group>-top[-<n>].png`, 24 × 24, several pictures each.
 *
 *   ./node_modules/.bin/tsx scripts/build-grounds.ts
 *
 * Every picture of a ground shares its border with the others, so any two of them join: what changes
 * from one to the next stays inside. How often each comes is in `view-core/src/ground-variants.ts`.
 * The other textures of the folder come from elsewhere (`docs/tileset-mapping.md`): never written here.
 */
import { resolve } from "node:path";
import sharp from "sharp";
import { randomOf } from "./voxel-props/kit.js";

const OUT = resolve(import.meta.dirname, "../packages/app/public/assets/tilesets/terrain-3d");
const SIZE = 24;

type Color = `#${string}`;
/** From shade to light. */
type Tones = readonly [Color, Color, Color, Color];
type Point = readonly [x: number, y: number];

const wrap = (value: number): number => ((value % SIZE) + SIZE) % SIZE;
const mix = (from: number, to: number, share: number): number => from + (to - from) * share;

class Picture {
  private readonly pixels: Color[];

  constructor(paint: (x: number, y: number) => Color) {
    this.pixels = Array.from({ length: SIZE * SIZE }, (_, at) =>
      paint(at % SIZE, Math.floor(at / SIZE)),
    );
  }

  /** Goes round the edges, as the ground does. */
  set(x: number, y: number, color: Color): void {
    this.pixels[wrap(y) * SIZE + wrap(x)] = color;
  }

  /** Letters of `colors`, a line per row; anything else leaves the ground as it is. */
  stamp(
    [left, top]: Point,
    rows: readonly string[],
    colors: Readonly<Record<string, Color>>,
  ): void {
    rows.forEach((row, y) => {
      [...row].forEach((letter, x) => {
        const color = colors[letter];
        if (color !== undefined) {
          this.set(left + x, top + y, color);
        }
      });
    });
  }

  /** A crack or a joint: one pixel wide, from point to point. */
  line(points: readonly Point[], color: Color): void {
    points.slice(1).forEach(([toX, toY], index) => {
      const [fromX, fromY] = points[index] ?? [toX, toY];
      const steps = Math.max(1, Math.abs(toX - fromX), Math.abs(toY - fromY));
      for (let step = 0; step <= steps; step++) {
        const share = step / steps;
        this.set(Math.round(mix(fromX, toX, share)), Math.round(mix(fromY, toY, share)), color);
      }
    });
  }

  async save(name: string): Promise<void> {
    const data = Buffer.from(
      this.pixels.flatMap((color) => [
        ...[1, 3, 5].map((at) => Number.parseInt(color.slice(at, at + 2), 16)),
        255,
      ]),
    );
    await sharp(data, { raw: { width: SIZE, height: SIZE, channels: 4 } })
      .png({ compressionLevel: 9, palette: true })
      .toFile(resolve(OUT, `${name}.png`));
  }
}

/** 0 on the border, where every picture is the same; 1 inside, where each is its own. */
function inside(x: number, y: number): number {
  const edge = Math.min(x, y, SIZE - 1 - x, SIZE - 1 - y);
  return Math.min(1, edge / 5);
}

/** Soft patches of about `cell` pixels, going round the edges; `cellY` for streaks. */
function patches(seed: number, cellX: number, cellY = cellX): (x: number, y: number) => number {
  const [columns, rows] = [SIZE / cellX, SIZE / cellY];
  const random = randomOf(seed);
  const knots = Array.from({ length: columns * rows }, random);
  const knot = (x: number, y: number): number => knots[(y % rows) * columns + (x % columns)] ?? 0;
  const ease = (share: number): number => share * share * (3 - 2 * share);
  return (x, y) => {
    const [column, row] = [Math.floor(x / cellX), Math.floor(y / cellY)];
    const [alongX, alongY] = [ease(x / cellX - column), ease(y / cellY - row)];
    return mix(
      mix(knot(column, row), knot(column + 1, row), alongX),
      mix(knot(column, row + 1), knot(column + 1, row + 1), alongX),
      alongY,
    );
  };
}

/** The patches of one picture: those of its ground on the border, its own inside. */
function ownPatches(ground: number, picture: number, cellX: number, cellY = cellX) {
  const shared = patches(ground, cellX, cellY);
  const own = patches(ground * 31 + picture + 1, cellX, cellY);
  return (x: number, y: number): number => mix(shared(x, y), own(x, y), inside(x, y));
}

const toneAt = (tones: Tones, value: number, limits: readonly [number, number, number]): Color =>
  tones[limits.filter((limit) => value > limit).length] ?? tones[0];

/** Boards lying along x. A board is cut inside the picture only, so that its ends always meet. */
function boards(tones: Tones, ground: number, picture: number, width: number): Picture {
  const random = randomOf(ground * 97 + picture);
  const streaks = ownPatches(ground, picture, 12, 2);
  const lengths = Array.from({ length: SIZE / width }, (_, board) => {
    const isCut = (board + picture) % 4 === 0;
    const from = 3 + Math.floor(random() * 7);
    return isCut ? { from, to: from + 8 + Math.floor(random() * 5), shift: random() - 0.5 } : null;
  });
  const result = new Picture((x, y) => {
    const board = Math.floor(y / width);
    if (y % width === width - 1) {
      return tones[0];
    }
    const cut = lengths[board];
    const isPiece = cut !== null && cut !== undefined && x > cut.from && x < cut.to;
    const board0 = ((board * 7) % 3) * 0.09;
    const value = streaks(x, y) + board0 + (isPiece ? cut.shift * 0.5 : 0);
    const light = y % width === 0 ? 0.16 : 0;
    return toneAt(tones, value + light, [0.08, 0.56, 1]);
  });
  lengths.forEach((cut, board) => {
    if (cut === null) {
      return;
    }
    const top = board * width;
    for (const x of [cut.from, cut.to]) {
      result.line(
        [
          [x, top],
          [x, top + width - 2],
        ],
        tones[0],
      );
    }
    if (width > 4) {
      result.set(cut.from + 2, top + 2, tones[0]);
      result.set(cut.to - 2, top + 2, tones[0]);
    }
  });
  return result;
}

/** Broken stone: flat facets, each of one tone, lit from the top left. */
function facets(tones: Tones, ground: number, picture: number, count: number): Picture {
  const shared = randomOf(ground);
  const own = randomOf(ground * 53 + picture);
  const seeds = Array.from({ length: count }, () => {
    const [x, y, tone] = [shared() * SIZE, shared() * SIZE, shared()];
    const isInside = inside(x, y) >= 1;
    return isInside
      ? { x: 6 + own() * 12, y: 6 + own() * 12, tone: own() }
      : { x, y, tone: tone * 0.75 };
  });
  const near = (x: number, y: number) =>
    seeds
      .map((seed) => {
        const dx = Math.abs(seed.x - x);
        const dy = Math.abs(seed.y - y);
        return {
          far: Math.hypot(Math.min(dx, SIZE - dx), Math.min(dy, SIZE - dy)),
          tone: seed.tone,
        };
      })
      .sort((a, b) => a.far - b.far);
  const rough = ownPatches(ground + 1, picture, 3);
  return new Picture((x, y) => {
    const [first, second] = near(x, y);
    if (first === undefined || second === undefined) {
      return tones[1];
    }
    const gap = second.far - first.far;
    if (gap < 0.75) {
      return tones[0];
    }
    return toneAt(tones, first.tone * 0.7 + rough(x, y) * 0.3, [-1, 0.45, 0.8]);
  });
}

/** Bare rock worn in steps: no joints, a lit lip on each step and its shade below. */
function ledges(tones: Tones, ground: number, picture: number): Picture {
  const [wide, fine, rough] = [
    ownPatches(ground, picture, 8, 6),
    ownPatches(ground + 1, picture, 4, 3),
    ownPatches(ground + 2, picture, 3, 2),
  ];
  const stepAt = (x: number, y: number): number => {
    const [column, row] = [wrap(x), wrap(y)];
    return Math.floor((wide(column, row) * 0.68 + fine(column, row) * 0.32) * 4.5);
  };
  return new Picture((x, y) => {
    const step = stepAt(x, y);
    if (stepAt(x, y - 1) > step || stepAt(x - 1, y - 1) > step) {
      return tones[0];
    }
    if (stepAt(x, y + 1) < step) {
      return tones[3];
    }
    return toneAt(tones, rough(x, y) * 0.5 + step * 0.1, [-1, 0.52, 1.1]);
  });
}

/** Short leaning blades over a base: those crossing the border are the same in every picture. */
function blades(tones: Tones, ground: number, picture: number): Picture {
  const base = ownPatches(ground, picture, 4);
  const result = new Picture((x, y) => (base(x, y) > 0.55 ? tones[2] : tones[1]));
  const shared = randomOf(ground);
  const own = randomOf(ground * 41 + picture);
  for (let blade = 0; blade < 74; blade++) {
    const place: Point = [Math.floor(shared() * SIZE), Math.floor(shared() * SIZE)];
    const isInside = inside(...place) >= 0.8;
    const [x, y] = isInside ? [4 + Math.floor(own() * 16), 4 + Math.floor(own() * 14)] : place;
    const tone = tones[[0, 3, 2, 3, 0][blade % 5] ?? 2] ?? tones[2];
    const lean = blade % 3 === 0 ? -1 : 1;
    result.set(x, y, tone);
    result.set(x, y + 1, tone);
    result.set(x + lean, y + 2, tone);
  }
  return result;
}

interface OwnGround {
  readonly group: string;
  readonly pictures: number;
  readonly draw: (picture: number) => Picture;
  readonly side?: () => Picture;
}

const OLD_WOOD: Tones = ["#4d423b", "#75675a", "#8b7c6c", "#a09080"];
const DARK_WOOD: Tones = ["#2e1f1d", "#4b322b", "#5e4136", "#724f3f"];
const MUD: Tones = ["#433352", "#5f4669", "#704f7b", "#8a6691"];
const SLAB: Tones = ["#474c57", "#686e79", "#797f89", "#8f959c"];
const CONCRETE: Tones = ["#6d6c6b", "#827f7b", "#8d8a85", "#99958f"];
const TILING: Tones = ["#81908f", "#9fb3b1", "#c2c9bf", "#d0d5ca"];
const DRY_GRASS: Tones = ["#7f6229", "#a58238", "#b8964a", "#cfb365"];
const PACKED_DIRT: Tones = ["#66472f", "#7f5b3d", "#8f6946", "#a07a54"];
const WET_SAND: Tones = ["#86704e", "#9d855d", "#ad956b", "#beab84"];
const CAVE_ROCK: Tones = ["#45414d", "#59545f", "#69636e", "#7b7580"];
const BROWN_ROCK: Tones = ["#5b4335", "#86664e", "#9b7a5f", "#b59679"];
const VOLCANIC_ROCK: Tones = ["#2e2a2e", "#494244", "#544c4e", "#665c5b"];
const PACKED_SNOW: Tones = ["#8fa9c2", "#a9c0d3", "#bccedc", "#cddbe4"];

const GROUNDS: readonly OwnGround[] = [
  {
    group: "weathered_wood",
    pictures: 5,
    draw: (picture) => {
      const wood = boards(OLD_WOOD, 11, picture, 6);
      if (picture === 4) {
        wood.stamp([8, 13], ["..xx....", "xxmmxx..", ".xmmmmx.", "...xx..."], {
          x: "#5e6b50",
          m: "#77855f",
        });
      }
      return wood;
    },
  },
  { group: "dark_wood", pictures: 4, draw: (picture) => boards(DARK_WOOD, 23, picture, 4) },
  {
    group: "mud",
    pictures: 4,
    draw: (picture) => {
      const slow = ownPatches(37, picture, 8, 6);
      const fine = ownPatches(38, picture, 6);
      const mud = new Picture((x, y) => {
        const value = slow(x, y) * 0.7 + fine(x, y) * 0.3;
        // Rings of the same height, as oil draws them on still water.
        const isRing = Math.abs(((value * 5) % 1) - 0.5) < 0.07;
        return isRing ? MUD[3] : toneAt(MUD, value, [0.2, 0.5, 0.95]);
      });
      const bubble = [".ll.", "l..d", "l..d", ".dd."];
      const colors = { l: "#b79ac0", d: MUD[0] } as const;
      if (picture === 1) {
        mud.stamp([7, 9], bubble, colors);
        mud.stamp([13, 14], ["ld"], colors);
      }
      if (picture === 2) {
        mud.stamp([14, 6], ["l", "d"], colors);
        mud.stamp([8, 15], ["ll", "dd"], colors);
      }
      return mud;
    },
  },
  {
    group: "slab",
    pictures: 5,
    draw: (picture) => {
      const wear = ownPatches(43, picture, 6);
      const isSplit = picture === 1;
      const slab = new Picture((x, y) => {
        const [u, v] = isSplit ? [x % 12, y] : [x, y];
        const last = isSplit ? 11 : SIZE - 1;
        if (u === 0 || v === 0) {
          return SLAB[0];
        }
        if (u === 1 || v === 1) {
          return SLAB[3];
        }
        if (u === last || v === SIZE - 1) {
          return SLAB[1];
        }
        return toneAt(SLAB, wear(x, y), [-1, 0.42, 1.1]);
      });
      if (picture === 2) {
        slab.line(
          [
            [1, 9],
            [6, 11],
            [9, 16],
            [14, 17],
            [17, 23],
          ],
          SLAB[0],
        );
        slab.line(
          [
            [9, 16],
            [7, 20],
          ],
          SLAB[0],
        );
      }
      if (picture === 3) {
        for (const [x, y] of [
          [4, 4],
          [19, 4],
          [4, 19],
          [19, 19],
        ] as const) {
          slab.stamp([x - 1, y - 1], ["ld", "dd"], { l: SLAB[3], d: SLAB[0] });
        }
      }
      return slab;
    },
  },
  {
    group: "concrete",
    pictures: 4,
    draw: (picture) => {
      const wide = ownPatches(53, picture, 8);
      const fine = ownPatches(54, picture, 2);
      const concrete = new Picture((x, y) =>
        toneAt(CONCRETE, wide(x, y) * 0.65 + fine(x, y) * 0.35, [0.14, 0.44, 0.74]),
      );
      if (picture === 2) {
        concrete.line(
          [
            [5, 5],
            [9, 9],
            [10, 14],
            [15, 18],
          ],
          CONCRETE[0],
        );
      }
      if (picture === 3) {
        concrete.stamp([8, 8], [".sss..", "sssss.", "ssssss", ".ssss."], { s: "#777470" });
      }
      return concrete;
    },
  },
  {
    group: "tiling",
    pictures: 4,
    draw: (picture) => {
      const tiling = new Picture((x, y) => {
        const [u, v] = [x % 12, y % 12];
        if (u === 0 || v === 0) {
          return TILING[0];
        }
        const isTinted = x < 12 === y < 12;
        if (isTinted) {
          return u === 1 || v === 1 ? "#afc1be" : TILING[1];
        }
        return u === 1 || v === 1 ? TILING[3] : TILING[2];
      });
      const shine = ["...s", "..s.", ".s..", "s..."];
      if (picture === 1) {
        tiling.stamp([16, 4], shine, { s: "#dce0d6" });
      }
      if (picture === 2) {
        tiling.stamp([4, 4], shine, { s: "#b9cac7" });
        tiling.stamp([4, 16], shine, { s: "#dce0d6" });
      }
      if (picture === 3) {
        tiling.line(
          [
            [13, 17],
            [17, 18],
            [19, 23],
          ],
          TILING[0],
        );
      }
      return tiling;
    },
  },
  {
    group: "dry_grass",
    pictures: 5,
    draw: (picture) => {
      const grass = blades(DRY_GRASS, 61, picture);
      const leaf = [".o", "or", "r."];
      const colors = { o: "#d9793a", r: "#a8452c" } as const;
      if (picture === 3) {
        grass.stamp([6, 7], leaf, colors);
        grass.stamp([15, 14], ["or.", ".ro"], colors);
      }
      if (picture === 4) {
        grass.stamp([12, 9], ["or.", ".ro"], { o: "#e0a040", r: "#b86a2c" });
      }
      return grass;
    },
    side: () => {
      const earth = patches(67, 4, 3);
      const fringe = randomOf(68);
      const roots = Array.from({ length: SIZE }, () => 2 + Math.floor(fringe() * 4));
      return new Picture((x, y) =>
        y < (roots[x] ?? 0)
          ? toneAt(DRY_GRASS, earth(x, y), [0.2, 0.5, 0.8])
          : toneAt(PACKED_DIRT, earth(x, y), [0.22, 0.5, 0.86]),
      );
    },
  },
  {
    group: "packed_dirt",
    pictures: 4,
    draw: (picture) => {
      const wide = ownPatches(71, picture, 6);
      const fine = ownPatches(72, picture, 3, 2);
      const dirt = new Picture((x, y) =>
        toneAt(PACKED_DIRT, wide(x, y) * 0.6 + fine(x, y) * 0.4, [0.2, 0.5, 0.78]),
      );
      const stone = [".ll.", "lmmd", ".dd."];
      const colors = { l: "#b9a68c", m: "#9c8a74", d: PACKED_DIRT[0] } as const;
      if (picture === 2) {
        dirt.stamp([6, 8], stone, colors);
        dirt.stamp([15, 15], ["lm", "dd"], colors);
      }
      if (picture === 3) {
        dirt.line(
          [
            [6, 6],
            [9, 10],
            [8, 14],
            [12, 18],
          ],
          PACKED_DIRT[0],
        );
        dirt.line(
          [
            [9, 10],
            [15, 11],
          ],
          PACKED_DIRT[0],
        );
      }
      return dirt;
    },
  },
  {
    group: "wet_sand",
    pictures: 4,
    draw: (picture) => {
      const bend = ownPatches(83, picture, 6);
      const fine = ownPatches(84, picture, 3);
      const sand = new Picture((x, y) => {
        // The marks the tide leaves: four waves a cell, bent by the patches.
        const wave = Math.sin(((y + bend(x, y) * 7) / 6) * Math.PI * 2);
        return toneAt(WET_SAND, wave * 0.32 + 0.4 + fine(x, y) * 0.2, [0.2, 0.44, 0.76]);
      });
      if (picture === 3) {
        sand.stamp([10, 10], [".ppw", "pwpw", ".ww."], { p: "#dcc0a8", w: "#b98d78" });
      }
      return sand;
    },
  },
  { group: "cave_rock", pictures: 5, draw: (picture) => facets(CAVE_ROCK, 91, picture, 9) },
  {
    group: "brown_rock",
    pictures: 5,
    draw: (picture) => {
      const rock = ledges(BROWN_ROCK, 113, picture);
      if (picture === 4) {
        // A vein of ochre.
        rock.line(
          [
            [5, 8],
            [9, 10],
            [13, 9],
            [18, 13],
          ],
          "#c98d4e",
        );
        rock.line(
          [
            [9, 11],
            [13, 10],
          ],
          "#a9703d",
        );
      }
      return rock;
    },
  },
  {
    group: "volcanic_rock",
    pictures: 5,
    draw: (picture) => {
      const rock = facets(VOLCANIC_ROCK, 95, picture, 8);
      // The holes the gas left. Those near the border are in every picture.
      const shared = randomOf(98);
      const own = randomOf(980 + picture);
      for (let hole = 0; hole < 16; hole++) {
        const place: Point = [Math.floor(shared() * SIZE), Math.floor(shared() * SIZE)];
        const [x, y] =
          inside(...place) >= 0.8
            ? [4 + Math.floor(own() * 15), 4 + Math.floor(own() * 15)]
            : place;
        rock.stamp([x, y], hole % 3 === 0 ? ["dd", "dd", "ll"] : ["d", "l"], {
          d: VOLCANIC_ROCK[0],
          l: VOLCANIC_ROCK[3],
        });
      }
      return rock;
    },
  },
  {
    group: "packed_snow",
    pictures: 4,
    draw: (picture) => {
      const wide = ownPatches(101, picture, 8, 6);
      const fine = ownPatches(102, picture, 3);
      const snow = new Picture((x, y) =>
        toneAt(PACKED_SNOW, wide(x, y) * 0.65 + fine(x, y) * 0.35, [0.18, 0.4, 0.68]),
      );
      if (picture === 2) {
        for (const [x, y] of [
          [7, 6],
          [12, 13],
        ] as const) {
          snow.stamp([x, y], [".dd.", "dssd", "dssd", ".ll."], {
            d: PACKED_SNOW[0],
            s: PACKED_SNOW[1],
            l: "#dbe5ea",
          });
        }
      }
      return snow;
    },
  },
];

for (const { group, pictures, draw, side } of GROUNDS) {
  for (let picture = 0; picture < pictures; picture++) {
    await draw(picture).save(picture === 0 ? `${group}-top` : `${group}-top-${picture}`);
  }
  await side?.().save(`${group}-side`);
}
process.stdout.write(`${GROUNDS.length} sols dessinés\n`);
