/**
 * Peint un terrain entier d'un seul tenant, pour les régions que le prototype P10 n'a pas : les règles du Japon repeint
 * (`outils/peindre.py` du prototype P17, hors git), au pixel d'un calque.
 *
 * Rampe hypsométrique à quatre tons, ombre qui tire vers le bleu et lumière vers le jaune, relief lu à deux échelles ;
 * plage ou falaise sur la côte ; mer à la vraie distance de la terre, un îlot gardant peu de plateau ; sous-bois sous les
 * forêts. Le bruit est haché : le terrain est reproductible.
 */
import { blur, type ReliefLayer, valueNoise } from "./world-map-relief.js";

type Rgb = readonly [number, number, number];

/** Un terrain à peindre : altitude en mètres, et la mer là où `land` est faux. */
export interface Terrain {
  readonly width: number;
  readonly height: number;
  readonly land: (x: number, y: number) => boolean;
  readonly altitude: (x: number, y: number) => number;
  /** Le sable d'un désert, à la place de la teinte d'altitude. */
  readonly desert: (x: number, y: number) => boolean;
  /** Une forêt : son sol est plus sombre. */
  readonly forest: (x: number, y: number) => boolean;
}

/** Limite haute en mètres, teinte de base. */
const RAMP: readonly (readonly [number, Rgb])[] = [
  [80, [88, 176, 64]],
  [250, [116, 194, 72]],
  [500, [156, 210, 88]],
  [850, [196, 212, 108]],
  [1300, [212, 186, 116]],
  [1900, [182, 142, 100]],
  [2450, [152, 144, 138]],
];
const SNOW: readonly Rgb[] = [
  [250, 252, 255],
  [242, 246, 252],
  [212, 220, 238],
  [186, 198, 226],
];
/** Éclairé, normal, ombre, ombre forte. */
const PALETTE: readonly (readonly Rgb[])[] = [
  ...RAMP.map(([, [r, g, b]]): readonly Rgb[] => [
    [Math.min(255, r * 1.1 + 12), Math.min(255, g * 1.08 + 9), Math.min(255, b * 1.04 + 4)],
    [r, g, b],
    [r * 0.8, g * 0.84, b * 0.9],
    [r * 0.62, g * 0.7, b * 0.82],
  ]),
  SNOW,
];
/** Les sables d'un désert, mêmes quatre tons. */
const DUNES: readonly Rgb[] = [
  [248, 234, 178],
  [240, 224, 160],
  [222, 200, 138],
  [202, 176, 118],
];
const SAND: Rgb = [240, 224, 160];
const SAND_DARK: Rgb = [216, 192, 128];
const CLIFF: Rgb = [166, 146, 124];
const CLIFF_DARK: Rgb = [112, 96, 84];
const FOAM: Rgb = [232, 248, 255];
const SURF: Rgb = [200, 232, 252];
/** Du haut-fond à l'abysse : jusqu'à quelle profondeur, la teinte et celle de ses vaguelettes. */
const SEA: readonly { readonly limit: number; readonly color: Rgb; readonly wave: Rgb }[] = [
  { limit: 5, color: [136, 200, 240], wave: [184, 228, 252] },
  { limit: 12, color: [96, 168, 232], wave: [152, 208, 248] },
  { limit: 28, color: [56, 128, 216], wave: [104, 168, 240] },
  { limit: 48, color: [42, 100, 188], wave: [80, 144, 224] },
  { limit: 74, color: [36, 88, 176], wave: [76, 136, 220] },
  { limit: Number.POSITIVE_INFINITY, color: [32, 80, 168], wave: [72, 128, 216] },
];
/** Portée de la distance à la terre et à la mer, en pixels de calque. */
const SEA_REACH = 96;
const SHORE_REACH = 14;
/** Mètres par pixel de calque, comme au P10 : règle les seuils d'ombrage. */
const METERS_PER_PIXEL = 600;
const WAVE_SHAPE = [
  [0, 1],
  [1, 0],
  [2, 0],
  [3, 1],
  [4, 1],
  [5, 0],
] as const;
const WAVE_COLUMN = 22;
const WAVE_ROW = 13;

/** Distance euclidienne de chaque pixel à `mask`, plafonnée à `reach + 1`. */
function euclideanDistance(
  mask: Uint8Array,
  width: number,
  height: number,
  reach: number,
): Float32Array {
  const far = reach + 1;
  const column = Float32Array.from(mask, (value) => (value === 1 ? 0 : far));
  for (let index = width; index < column.length; index++) {
    column[index] = Math.min(column[index] ?? far, (column[index - width] ?? far) + 1);
  }
  for (let index = column.length - width - 1; index >= 0; index--) {
    column[index] = Math.min(column[index] ?? far, (column[index + width] ?? far) + 1);
  }
  const distance = new Float32Array(column.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let best = far * far;
      for (let other = Math.max(0, x - reach); other <= Math.min(width - 1, x + reach); other++) {
        const vertical = column[y * width + other] ?? far;
        best = Math.min(best, vertical * vertical + (other - x) * (other - x));
      }
      distance[y * width + x] = Math.sqrt(best);
    }
  }
  return distance;
}

function smoothstep(value: number, low: number, high: number): number {
  const t = Math.min(1, Math.max(0, (value - low) / (high - low)));
  return t * t * (3 - 2 * t);
}

/** Comble les mares de moins de `POND` pixels, restes du bruit de la côte. */
const POND = 70;
function fillPonds(land: Uint8Array, width: number): void {
  const seen = Uint8Array.from(land);
  for (let start = 0; start < land.length; start++) {
    if (seen[start] === 1) {
      continue;
    }
    seen[start] = 1;
    const pond = [start];
    for (const index of pond) {
      for (const next of [index - 1, index + 1, index - width, index + width]) {
        if (seen[next] === 0) {
          seen[next] = 1;
          pond.push(next);
        }
      }
    }
    if (pond.length < POND) {
      for (const index of pond) {
        land[index] = 1;
      }
    }
  }
}

/** Bruit lissé centré sur zéro. */
const noise = (x: number, y: number, cell: number, seed: number): number =>
  valueNoise(x, y, cell, seed) - 0.5;

export function paintTerrain(terrain: Terrain): { water: ReliefLayer; land: ReliefLayer } {
  const { width, height } = terrain;
  const size = width * height;
  const field = (at: (x: number, y: number, index: number) => number): Float32Array => {
    const values = new Float32Array(size);
    for (let index = 0; index < size; index++) {
      const x = index % width;
      values[index] = at(x, (index - x) / width, index);
    }
    return values;
  };
  const land = Uint8Array.from(field((x, y) => (terrain.land(x, y) ? 1 : 0)));
  fillPonds(land, width);
  const toLand = euclideanDistance(land, width, height, SEA_REACH);
  const shore = euclideanDistance(
    land.map((value) => 1 - value),
    width,
    height,
    SHORE_REACH,
  );

  const raw = blur(field(terrain.altitude), width, height, 1.4);
  const altitude = field((x, y, index) => {
    if (land[index] === 0) {
      return 0;
    }
    const value = raw[index] ?? 0;
    // Une plaine vallonne à peine, une montagne beaucoup.
    const hills = Math.max(0, noise(x, y, 74, 64) + noise(x, y, 31, 65) * 0.6) * 620;
    const roll =
      hills + noise(x, y, 38, 61) * 150 + noise(x, y, 17, 62) * 90 + noise(x, y, 8, 63) * 34;
    const rolled = Math.max(0, value + roll * (0.55 + Math.min(1500, value) / 900));
    const grain = noise(x, y, 31, 51) * 70 + noise(x, y, 9, 52) * 24;
    return Math.max(0, rolled + grain) * (0.45 + 0.55 * smoothstep(shore[index] ?? 0, 0, 12));
  });
  const near = blur(altitude, width, height, 1.3);
  const wide = blur(altitude, width, height, 5.6);
  const coastal = blur(altitude, width, height, 2.4);
  /** Un îlot n'a pas le plateau d'une grande côte. */
  const mass = blur(Float32Array.from(land), width, height, 27);

  const clamped = (values: Float32Array, x: number, y: number): number =>
    values[Math.min(height - 1, Math.max(0, y)) * width + Math.min(width - 1, Math.max(0, x))] ?? 0;
  /** Pente vers le nord-ouest : positive au soleil, négative à l'ombre. */
  const slope = (values: Float32Array, x: number, y: number): number =>
    (clamped(values, x + 1, y) -
      clamped(values, x - 1, y) +
      clamped(values, x, y + 1) -
      clamped(values, x, y - 1)) /
    (2 * METERS_PER_PIXEL);
  const levelOf = (value: number): number => {
    const level = RAMP.findIndex(([limit]) => value <= limit);
    return level < 0 ? RAMP.length : level;
  };
  const levels = Uint8Array.from(altitude, levelOf);
  const levelAt = (x: number, y: number, fallback: number): number =>
    x < 0 || y < 0 ? fallback : (levels[y * width + x] ?? fallback);

  function groundColor(x: number, y: number, index: number): Rgb {
    const value = altitude[index] ?? 0;
    const checker = (x + y) % 2 === 0;
    const grade = slope(near, x, y) * 0.8 + slope(wide, x, y) * 0.7;
    const lit = grade > 0.018 || (grade > 0.013 && checker);
    const shaded = grade < -0.018 || (grade < -0.013 && checker);
    const tone = lit ? 0 : grade < -0.062 ? 3 : shaded ? 2 : 1;
    const level = levels[index] ?? 0;
    const distance = shore[index] ?? 0;
    const height = coastal[index] ?? 0;
    const beach = Math.min(4, Math.max(1.1, 2.4 + noise(x, y, 33, 71) * 3.2));
    if (distance <= beach && height < 170) {
      return distance <= 1 ? SAND_DARK : SAND;
    }
    if (distance <= 2 && height >= 230) {
      return distance <= 1 ? CLIFF_DARK : CLIFF;
    }
    if (distance <= 1) {
      return PALETTE[level]?.[3] ?? SAND;
    }
    if (terrain.desert(x, y)) {
      const dune = noise(x + y * 0.6, y * 1.8, 11, 61) - noise(x + y * 0.6 + 2, y * 1.8, 11, 61);
      const wave = dune > 0.07 ? 0 : dune < -0.14 ? 3 : dune < -0.06 ? 2 : 1;
      return DUNES[wave] ?? SAND;
    }
    const above = levelOf(value * 1.05 + 18);
    const shown = PALETTE[above !== level && checker ? above : level] ?? SNOW;
    const [r, g, b] = shown[tone] ?? SAND;
    const contour = levelAt(x, y - 1, level) !== level || levelAt(x - 1, y, level) !== level;
    if (contour && (checker || level >= 5)) {
      const [r2, g2, b2] = PALETTE[level]?.[2] ?? SAND;
      return [(r + r2) / 2, (g + g2) / 2, (b + b2) / 2];
    }
    const undergrowth = distance > 7 && (x + y * 2) % 4 < 2 && terrain.forest(x, y);
    return undergrowth ? [r * 0.84, g * 0.92, b * 0.84] : [r, g, b];
  }

  const bands = new Uint8Array(size);
  function seaColor(x: number, y: number, index: number): Rgb {
    const distance = toLand[index] ?? 0;
    const checker = (x + y) % 2 === 0;
    const shelf = Math.min(1, (mass[index] ?? 0) / 0.2);
    const depth =
      distance * (1 + 1.5 * (1 - shelf)) +
      noise(x, y, 46, 31) * 30 * Math.min(1, distance / 40) +
      noise(x, y, 17, 32) * 9 * Math.min(1, distance / 14) +
      // Au bord, toujours les abysses : l'écran prolonge la mer au-delà.
      (1 - smoothstep(Math.min(x, y, width - 1 - x, height - 1 - y), 4, 60)) * 110;
    const band = SEA.findIndex(
      ({ limit }) => depth <= limit || (checker && depth <= limit * 1.05 + 1.2),
    );
    bands[index] = band;
    if (distance <= 1 || (distance <= 2 && checker)) {
      return FOAM;
    }
    if (distance > 3.2 && distance <= 4.2 && noise(x, y, 5, 33) > -0.06) {
      return SURF;
    }
    return SEA[band]?.color ?? FOAM;
  }

  const blank = (): ReliefLayer => ({ data: Buffer.alloc(size * 4), width, height });
  const layers = { water: blank(), land: blank() };
  const put = ({ data }: ReliefLayer, index: number, color: Rgb): void => {
    color.forEach((channel, offset) => {
      data[index * 4 + offset] = Math.trunc(channel);
    });
    data[index * 4 + 3] = 255;
  };
  for (let index = 0; index < size; index++) {
    const x = index % width;
    const y = (index - x) / width;
    if (land[index] === 1) {
      put(layers.land, index, groundColor(x, y, index));
    } else {
      put(layers.water, index, seaColor(x, y, index));
    }
  }
  // Une vaguelette par case, décalée au hasard, quatre fois sur dix aucune.
  for (let row = 0; row * WAVE_ROW < height; row++) {
    for (let column = 0; column * WAVE_COLUMN < width; column++) {
      const chance = (seed: number): number => valueNoise(column, row, 1, seed);
      const left = column * WAVE_COLUMN + Math.floor(chance(34) * 16);
      const top = row * WAVE_ROW + Math.floor(chance(35) * 11);
      if (chance(36) < 0.4) {
        continue;
      }
      for (const [dx, dy] of WAVE_SHAPE) {
        const index = (top + dy) * width + left + dx;
        if (left + dx < width && top + dy < height && (toLand[index] ?? 0) > 5.5) {
          put(layers.water, index, SEA[bands[index] ?? 0]?.wave ?? SURF);
        }
      }
    }
  }
  return layers;
}
