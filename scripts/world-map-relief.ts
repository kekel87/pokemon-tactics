/**
 * Retouches du relief (plans 253 et 326), peintes à l'empaquetage dans les calques d'eau et de terre du prototype P10
 * recadrés, avant leur agrandissement : le volcan de Cramois'Île, le lac devant la Caverne Azurée et les lacs que le
 * prototype creuse sous cinq villes de Hoenn.
 *
 * Les règles reprennent celles qui ont peint le P10 (`outils/zones_p10.py`, hors git) pour que la retouche ne se
 * distingue pas du reste : rampe hypsométrique et ses quatre tons (éclairé au nord-ouest, normal, ombre, ombre
 * forte) selon la pente, transitions tramées, courbes de niveau en demi-teinte tramée, plage ou falaise sur la
 * côte, bandes de profondeur et écume de la mer. Le bruit est un bruit de valeur haché : la retouche est
 * reproductible, mais ses motifs ne sont pas ceux du P10.
 *
 * Coordonnées : pixels des calques recadrés (pixels de carte / `WORLD_MAP_SCALE`).
 */

/** Un calque RGBA brut. */
export interface ReliefLayer {
  readonly data: Buffer;
  readonly width: number;
  readonly height: number;
}

type Rgb = readonly [number, number, number];

/** Rampe hypsométrique du P10 : limite haute en mètres, teinte de base. */
const RAMP: readonly (readonly [number, Rgb])[] = [
  [80, [88, 176, 64]],
  [250, [116, 194, 72]],
  [500, [156, 210, 88]],
  [850, [196, 212, 108]],
  [1300, [212, 186, 116]],
  [1900, [182, 142, 100]],
  [2600, [152, 144, 138]],
  [99999, [242, 246, 252]],
];
const LIMITS = RAMP.slice(0, -1).map(([limit]) => limit);

const SAND: Rgb = [240, 224, 160];
const SAND_DARK: Rgb = [216, 192, 128];
const CLIFF: Rgb = [166, 146, 124];
const CLIFF_DARK: Rgb = [112, 96, 84];
const LAVA: Rgb = [248, 104, 40];
const FOAM: Rgb = [232, 248, 255];
const SURF: Rgb = [200, 232, 252];
/** Bandes de la mer, de la plus profonde à la plus claire, et la profondeur où chacune commence. */
const SEA_BANDS: readonly Rgb[] = [
  [32, 80, 168],
  [40, 96, 184],
  [56, 128, 216],
  [96, 168, 232],
  [136, 200, 240],
];
const SEA_LIMITS = [62, 28, 10, 4] as const;
/** Vaguelettes du P10, une par bande : elles comptent pour la bande où elles sont peintes. */
const WAVES: readonly Rgb[] = [
  [72, 128, 216],
  [80, 144, 224],
  [104, 168, 240],
  [152, 208, 248],
  [184, 228, 252],
];

/** Mètres par pixel de calque (`km_px` de la zone Japon du P10) : règle les seuils d'ombrage. */
const METERS_PER_PIXEL = 600;
/** Altitude d'une terre basse qu'on repeint (vert du bas de la rampe). */
const LOWLAND = 10;

const mapRgb = ([r, g, b]: Rgb, f: (channel: number) => number): Rgb => [f(r), f(g), f(b)];

/** Éclairé, normal, ombre, ombre forte : les quatre tons d'une teinte de la rampe. */
function tones(color: Rgb): readonly Rgb[] {
  return [
    mapRgb(color, (c) => Math.min(255, Math.trunc(c * 1.09 + 10))),
    color,
    mapRgb(color, (c) => Math.trunc(c * 0.84)),
    mapRgb(color, (c) => Math.trunc(c * 0.7)),
  ];
}
const PALETTE = RAMP.map(([, color]) => tones(color));

function levelOf(height: number): number {
  let level = 0;
  while (level < LIMITS.length && (LIMITS[level] ?? 0) < height) {
    level++;
  }
  return level;
}

function hash(x: number, y: number, seed: number): number {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Bruit de valeur lissé dans [0, 1], maille `cell` en pixels. */
function valueNoise(x: number, y: number, cell: number, seed: number): number {
  const gx = x / cell;
  const gy = y / cell;
  const ix = Math.floor(gx);
  const iy = Math.floor(gy);
  const smooth = (t: number) => t * t * (3 - 2 * t);
  const fx = smooth(gx - ix);
  const fy = smooth(gy - iy);
  const top = hash(ix, iy, seed) * (1 - fx) + hash(ix + 1, iy, seed) * fx;
  const bottom = hash(ix, iy + 1, seed) * (1 - fx) + hash(ix + 1, iy + 1, seed) * fx;
  return top * (1 - fy) + bottom * fy;
}

/** Une fenêtre de travail sur les calques. */
interface Box {
  readonly x0: number;
  readonly y0: number;
  readonly w: number;
  readonly h: number;
}

function boxAround(x: number, y: number, rx: number, ry: number): Box {
  const x0 = Math.floor(x - rx);
  const y0 = Math.floor(y - ry);
  return { x0, y0, w: Math.ceil(x + rx) - x0 + 1, h: Math.ceil(y + ry) - y0 + 1 };
}

/** Distance de chaque pixel de la fenêtre au masque, en pas de quatre voisins, plafonnée à `steps + 1`. */
function distanceTo(box: Box, mask: (x: number, y: number) => boolean, steps: number): Int16Array {
  const distance = new Int16Array(box.w * box.h).fill(steps + 1);
  let front: number[] = [];
  for (let j = 0; j < box.h; j++) {
    for (let i = 0; i < box.w; i++) {
      if (mask(box.x0 + i, box.y0 + j)) {
        distance[j * box.w + i] = 0;
        front.push(j * box.w + i);
      }
    }
  }
  for (let step = 1; step <= steps && front.length > 0; step++) {
    const next: number[] = [];
    for (const index of front) {
      const i = index % box.w;
      const j = (index - i) / box.w;
      for (const [di, dj] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const) {
        const ni = i + di;
        const nj = j + dj;
        const neighbour = nj * box.w + ni;
        if (ni >= 0 && nj >= 0 && ni < box.w && nj < box.h && distance[neighbour] === steps + 1) {
          distance[neighbour] = step;
          next.push(neighbour);
        }
      }
    }
    front = next;
  }
  return distance;
}

/** Flou quasi gaussien du P10 : trois flous en boîte séparables, bords étendus. */
function blur(field: Float32Array, w: number, h: number, radius: number): Float32Array {
  const r = Math.max(1, Math.round(radius));
  let out = Float32Array.from(field);
  for (let pass = 0; pass < 3; pass++) {
    for (const horizontal of [false, true]) {
      const next = new Float32Array(w * h);
      for (let j = 0; j < h; j++) {
        for (let i = 0; i < w; i++) {
          let sum = 0;
          for (let k = -r; k <= r; k++) {
            const ii = horizontal ? Math.min(w - 1, Math.max(0, i + k)) : i;
            const jj = horizontal ? j : Math.min(h - 1, Math.max(0, j + k));
            sum += out[jj * w + ii] ?? 0;
          }
          next[j * w + i] = sum / (2 * r + 1);
        }
      }
      out = next;
    }
  }
  return out;
}

/** Les calques d'eau et de terre, complémentaires : un pixel est l'un ou l'autre. */
export class Relief {
  constructor(
    private readonly water: ReliefLayer,
    private readonly land: ReliefLayer,
    /** Décalage des calques recadrés dans la zone P10, pour que la trame tombe sur celle du P10. */
    private readonly origin: { readonly x: number; readonly y: number },
  ) {}

  isLand(x: number, y: number): boolean {
    if (x < 0 || y < 0 || x >= this.land.width || y >= this.land.height) {
      return false;
    }
    return (this.land.data[(y * this.land.width + x) * 4 + 3] ?? 0) > 200;
  }

  checker(x: number, y: number): boolean {
    return (x + this.origin.x + y + this.origin.y) % 2 === 0;
  }

  noise(x: number, y: number, cell: number, seed: number): number {
    return valueNoise(x + this.origin.x, y + this.origin.y, cell, seed);
  }

  setLand(x: number, y: number, color: Rgb): void {
    this.put(this.land, x, y, color, 255);
    this.put(this.water, x, y, color, 0);
  }

  setWater(x: number, y: number, color: Rgb): void {
    this.put(this.water, x, y, color, 255);
    this.put(this.land, x, y, color, 0);
  }

  /** Bande de mer d'un pixel d'eau (0 abysses … 4 haut-fond, 5 écume), d'après sa couleur. */
  seaBand(x: number, y: number): number {
    const offset = (y * this.water.width + x) * 4;
    const color = [0, 1, 2].map((c) => this.water.data[offset + c] ?? 0);
    const same = (other: Rgb) => other.every((value, c) => value === color[c]);
    const band = SEA_BANDS.findIndex(same);
    if (band >= 0) {
      return band;
    }
    const wave = WAVES.findIndex(same);
    return wave >= 0 ? wave : SEA_BANDS.length;
  }

  /** L'altitude d'un terrain déjà peint, au milieu de sa bande ; `null` pour l'eau, la plage et les courbes. */
  landHeight(x: number, y: number): number | null {
    const offset = (y * this.land.width + x) * 4;
    const level = PALETTE.findIndex((shades) =>
      shades.some((shade) => shade.every((value, c) => value === this.land.data[offset + c])),
    );
    return this.isLand(x, y) ? (LEVEL_HEIGHTS[level] ?? null) : null;
  }

  private put(layer: ReliefLayer, x: number, y: number, [r, g, b]: Rgb, alpha: number): void {
    if (x < 0 || y < 0 || x >= layer.width || y >= layer.height) {
      return;
    }
    const offset = (y * layer.width + x) * 4;
    layer.data[offset] = r;
    layer.data[offset + 1] = g;
    layer.data[offset + 2] = b;
    layer.data[offset + 3] = alpha;
  }
}

/** Couleur de mer à `distance` pixels de la terre : bandes tramées, écume et ressac comme au P10. */
function seaColor(
  relief: Relief,
  x: number,
  y: number,
  distance: number,
): { band: number; color: Rgb } {
  const depth =
    distance + (relief.noise(x, y, 26, 31) - 0.5) * 7 + (relief.noise(x, y, 9, 32) - 0.5) * 2;
  let band = 0;
  SEA_LIMITS.forEach((limit, index) => {
    if (depth <= limit || (depth <= limit + 2.2 && relief.checker(x, y))) {
      band = index + 1;
    }
  });
  if (distance === 1 || (distance === 2 && relief.checker(x, y))) {
    return { band: SEA_BANDS.length, color: FOAM };
  }
  if (distance === 4 && relief.noise(x, y, 5, 33) > 0.42) {
    return { band: SEA_BANDS.length, color: SURF };
  }
  return { band, color: SEA_BANDS[band] ?? FOAM };
}

/** Repeint la mer autour d'une terre gagnée : là où la côte s'est rapprochée, l'eau devient moins profonde. */
function reshoreSea(relief: Relief, box: Box, wasLand: (x: number, y: number) => boolean): void {
  const before = distanceTo(box, wasLand, 32);
  const after = distanceTo(box, (x, y) => relief.isLand(x, y), 32);
  for (let j = 0; j < box.h; j++) {
    for (let i = 0; i < box.w; i++) {
      const x = box.x0 + i;
      const y = box.y0 + j;
      const distance = after[j * box.w + i] ?? 0;
      if (distance === 0 || distance >= (before[j * box.w + i] ?? 0)) {
        continue;
      }
      const { band, color } = seaColor(relief, x, y, distance);
      if (band > relief.seaBand(x, y)) {
        relief.setWater(x, y, color);
      }
    }
  }
}

/**
 * La couleur d'un terrain de la fenêtre d'après son altitude (0 en mer) et sa distance à la mer : rampe, ombrage
 * au nord-ouest, courbes de niveau tramées, plage basse ou falaise haute, comme au P10.
 */
function terrainColors(
  relief: Relief,
  box: Box,
  height: Float32Array,
  coast: Int16Array,
): (i: number, j: number) => Rgb {
  const smooth = blur(height, box.w, box.h, 1.6);
  const coastHeight = blur(height, box.w, box.h, 3);
  const at = (field: Float32Array | Int16Array, i: number, j: number) =>
    field[Math.min(box.h - 1, Math.max(0, j)) * box.w + Math.min(box.w - 1, Math.max(0, i))] ?? 0;
  return (i, j) => {
    const value = height[j * box.w + i] ?? 0;
    // pente tournée vers le nord-ouest : éclairée ; vers le sud-est : à l'ombre
    const gradeX = (at(smooth, i + 1, j) - at(smooth, i - 1, j)) / 2;
    const gradeY = (at(smooth, i, j + 1) - at(smooth, i, j - 1)) / 2;
    const grade = (gradeX + gradeY) / METERS_PER_PIXEL;
    const tone = grade > 0.018 ? 0 : grade < -0.07 ? 3 : grade < -0.018 ? 2 : 1;
    const level = levelOf(value);
    const above = levelOf(value * 1.05 + 18);
    const checker = relief.checker(box.x0 + i, box.y0 + j);
    const shown = above !== level && checker ? above : level;
    const levelAt = (di: number, dj: number) => levelOf(at(height, i + di, j + dj));
    const contour = (j > 0 && levelAt(0, -1) !== level) || (i > 0 && levelAt(-1, 0) !== level);
    const distance = coast[j * box.w + i] ?? 0;
    const shore = coastHeight[j * box.w + i] ?? 0;
    if (distance <= 3 && shore < 140) {
      return distance === 1 ? SAND_DARK : SAND;
    }
    if (distance <= 2 && shore >= 260) {
      return distance === 1 ? CLIFF_DARK : CLIFF;
    }
    if (distance === 1) {
      return PALETTE[level]?.[3] ?? SAND;
    }
    // courbe en demi-teinte tramée, sauf sur un flanc raide où les bandes n'ont qu'un pixel : la trame les noierait
    if (contour && checker && Math.abs(grade) < 0.07) {
      const normal = PALETTE[level]?.[1] ?? SAND;
      const shade = PALETTE[level]?.[2] ?? SAND;
      return [
        Math.trunc((normal[0] + shade[0]) / 2),
        Math.trunc((normal[1] + shade[1]) / 2),
        Math.trunc((normal[2] + shade[2]) / 2),
      ];
    }
    return PALETTE[shown]?.[tone] ?? SAND;
  };
}

/** Un terrain entier à peindre, à la résolution des calques : altitude en mètres, et la mer là où `land` est faux. */
export interface Terrain {
  readonly width: number;
  readonly height: number;
  readonly land: (x: number, y: number) => boolean;
  readonly altitude: (x: number, y: number) => number;
  /** Le sable d'un désert, à la place de la teinte d'altitude. */
  readonly desert: (x: number, y: number) => boolean;
}

/** Lissage de l'altitude, pour les grandes formes du P10 plutôt que chaque ravin. */
const TERRAIN_SMOOTHING = 3;
/** Une vaguelette, et l'écart moyen de l'une à l'autre. */
const WAVE_SHAPE = [
  [0, 0],
  [1, -1],
  [2, 0],
  [3, 0],
  [4, -1],
] as const;
const WAVE_SPACING = 17;

/** Portée de la mer peinte par sa distance à la terre : au-delà, les abysses. */
const SEA_REACH = 90;

/** Peint un terrain que le prototype P10 n'a pas (Unys, plan 329), avec les mêmes règles. */
export function paintTerrain(terrain: Terrain): { water: ReliefLayer; land: ReliefLayer } {
  const { width, height } = terrain;
  const blank = (): ReliefLayer => ({ data: Buffer.alloc(width * height * 4), width, height });
  const water = blank();
  const land = blank();
  const relief = new Relief(water, land, { x: 0, y: 0 });
  const box: Box = { x0: 0, y0: 0, w: width, h: height };
  const coast = distanceTo(box, (x, y) => !terrain.land(x, y), 4);
  const toLand = distanceTo(box, terrain.land, SEA_REACH);
  const raw = new Float32Array(width * height).map((_, index) =>
    terrain.altitude(index % width, Math.floor(index / width)),
  );
  const altitudes = blur(raw, width, height, TERRAIN_SMOOTHING).map((value, index) => {
    const distance = coast[index] ?? 0;
    const slope = distance === 0 ? 0 : distance <= 3 ? 0.55 + 0.15 * distance : 1;
    return Math.max(LOWLAND, value) * slope;
  });
  const colorAt = terrainColors(relief, box, altitudes, coast);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const distance = toLand[y * width + x] ?? 0;
      if (distance > 0) {
        relief.setWater(x, y, seaColor(relief, x, y, distance).color);
        continue;
      }
      const color = colorAt(x, y);
      const dune = relief.noise(x, y, 7, 61) > 0.62;
      relief.setLand(x, y, terrain.desert(x, y) ? (dune ? SAND_DARK : SAND) : color);
    }
  }
  for (let row = 1; row * WAVE_SPACING < height; row++) {
    for (let column = 0; column * WAVE_SPACING < width; column++) {
      const x = Math.round((column + hash(column, row, 34)) * WAVE_SPACING);
      const y = Math.round((row + hash(column, row, 35) * 0.8) * WAVE_SPACING);
      const open = (toLand[y * width + x] ?? 0) > SEA_LIMITS[3] + 6 && x + 5 < width && y < height;
      const color = open ? WAVES[relief.seaBand(x, y)] : undefined;
      if (color !== undefined && hash(column, row, 36) > 0.35) {
        for (const [dx, dy] of WAVE_SHAPE) {
          relief.setWater(x + dx, y + dy, color);
        }
      }
    }
  }
  return { water, land };
}

/** Le volcan : un cône à cratère, en pixels de calque. */
export interface Volcano {
  /** Centre du cratère. */
  readonly x: number;
  readonly y: number;
  /** Rayon du bord du cratère. */
  readonly craterRadius: number;
  /** Altitude du bord du cratère et profondeur du cratère, en mètres. */
  readonly rim: number;
  readonly crater: number;
  /** Ellipses de terre qui élargissent l'île autour du cratère. */
  readonly widen: readonly {
    readonly x: number;
    readonly y: number;
    readonly radiusX: number;
    readonly radiusY: number;
  }[];
}

/** Portée d'un volcan autour de son cratère, en pixels de calque : l'île entière y tient. */
const VOLCANO_REACH = 36;
/** Directions où le pied du cône est mesuré jusqu'à la côte. */
const VOLCANO_RAYS = 96;

/**
 * Fait de l'île un volcan : ses flancs partent du cratère et descendent jusqu'à la côte dans toutes les
 * directions, le pied du cône suivant le contour de l'île. La retouche est repeinte par la rampe, l'ombrage et
 * la côte du P10, et la mer reprend ses bandes là où l'île s'est à peine élargie.
 */
export function raiseVolcano(relief: Relief, volcano: Volcano): void {
  const polar = (x: number, y: number) => {
    const dx = x - volcano.x;
    const dy = y - volcano.y;
    return { r: Math.hypot(dx, dy), angle: Math.atan2(dy, dx) };
  };
  const box = boxAround(volcano.x, volcano.y, VOLCANO_REACH, VOLCANO_REACH);
  const wasLand = new Set<number>();
  for (let j = 0; j < box.h; j++) {
    for (let i = 0; i < box.w; i++) {
      if (relief.isLand(box.x0 + i, box.y0 + j)) {
        wasLand.add(j * box.w + i);
      }
    }
  }
  const index = (x: number, y: number) => (y - box.y0) * box.w + (x - box.x0);
  const inside = (x: number, y: number) =>
    x >= box.x0 && y >= box.y0 && x < box.x0 + box.w && y < box.y0 + box.h;
  const { widen } = volcano;
  const grown = (x: number, y: number) =>
    widen.some(
      (ellipse) =>
        ((x - ellipse.x) / ellipse.radiusX) ** 2 + ((y - ellipse.y) / ellipse.radiusY) ** 2 < 1,
    );
  const isLand = (x: number, y: number) =>
    inside(x, y) ? wasLand.has(index(x, y)) || grown(x, y) : relief.isLand(x, y);
  // pied du cône : la côte de l'île, mesurée le long de chaque rayon puis lissée d'un rayon à l'autre
  const reached = Array.from({ length: VOLCANO_RAYS }, (_, ray) => {
    const angle = (ray / VOLCANO_RAYS) * Math.PI * 2;
    let r = 0;
    while (
      r < VOLCANO_REACH &&
      isLand(
        Math.round(volcano.x + Math.cos(angle) * r),
        Math.round(volcano.y + Math.sin(angle) * r),
      )
    ) {
      r += 0.25;
    }
    return r;
  });
  const feet = reached.map((_, ray) => {
    let sum = 0;
    for (let k = -2; k <= 2; k++) {
      sum += reached[(ray + k + VOLCANO_RAYS) % VOLCANO_RAYS] ?? 0;
    }
    return sum / 5;
  });
  const footAt = (angle: number) => {
    const position =
      ((((angle / (Math.PI * 2)) * VOLCANO_RAYS) % VOLCANO_RAYS) + VOLCANO_RAYS) % VOLCANO_RAYS;
    const ray = Math.floor(position);
    const within = position - ray;
    const from = feet[ray] ?? 0;
    const to = feet[(ray + 1) % VOLCANO_RAYS] ?? 0;
    return from + (to - from) * within;
  };
  const coneHeight = (x: number, y: number): number => {
    const { r, angle } = polar(x, y);
    const foot = footAt(angle);
    if (r >= foot) {
      return 0;
    }
    if (r < volcano.craterRadius) {
      return volcano.rim - volcano.crater * (1 - (r / volcano.craterRadius) ** 2);
    }
    const slope = (foot - r) / (foot - volcano.craterRadius);
    // ravines rayonnantes : le flanc se creuse en côtes
    return volcano.rim * slope ** 1.5 * (1 + 0.08 * Math.sin(9 * angle + 0.4));
  };
  /** L'île repeinte : tout ce qui tient dans le pied du cône, côte comprise (pas la terre voisine). */
  const onVolcano = (x: number, y: number) => {
    const { r, angle } = polar(x, y);
    return isLand(x, y) && r < footAt(angle) + 1.5;
  };
  const coast = distanceTo(box, (x, y) => !isLand(x, y), 4);

  const height = new Float32Array(box.w * box.h);
  for (let j = 0; j < box.h; j++) {
    for (let i = 0; i < box.w; i++) {
      const x = box.x0 + i;
      const y = box.y0 + j;
      if (!isLand(x, y)) {
        continue;
      }
      let value =
        Math.max(LOWLAND, coneHeight(x, y)) +
        (relief.noise(x, y, 31, 51) - 0.5) * 70 +
        (relief.noise(x, y, 9, 52) - 0.5) * 24;
      value = Math.max(0, value);
      const distance = coast[j * box.w + i] ?? 0;
      // au bord de mer, la terre descend à la côte
      if (distance <= 3) {
        value *= 0.55 + 0.15 * distance;
      }
      height[j * box.w + i] = value;
    }
  }
  const colorAt = terrainColors(relief, box, height, coast);
  for (let j = 0; j < box.h; j++) {
    for (let i = 0; i < box.w; i++) {
      const x = box.x0 + i;
      const y = box.y0 + j;
      if (!onVolcano(x, y)) {
        continue;
      }
      let color = colorAt(i, j);
      // cratère : paroi intérieure éclairée au sud-est (elle regarde le nord-ouest), à l'ombre au nord-ouest ;
      // fond dans l'ombre forte, la lave luit au centre
      const { r } = polar(x, y);
      const rock = PALETTE[levelOf(volcano.rim)] ?? [];
      if (r < 0.8) {
        color = LAVA;
      } else if (r < volcano.craterRadius - 1.4) {
        color = rock[3] ?? color;
      } else if (r < volcano.craterRadius) {
        color = (x - volcano.x + (y - volcano.y) > 0 ? rock[0] : rock[2]) ?? color;
      }
      relief.setLand(x, y, color);
    }
  }
  const sea = boxAround(volcano.x, volcano.y, VOLCANO_REACH + 20, VOLCANO_REACH + 20);
  reshoreSea(relief, sea, (x, y) =>
    inside(x, y) ? wasLand.has(index(x, y)) : relief.isLand(x, y),
  );
}

/** Un petit lac ovale, ou un bout de côte gagné sur la mer, en pixels de calque. */
export interface Lake {
  readonly x: number;
  readonly y: number;
  readonly radiusX: number;
  readonly radiusY: number;
}

/** Creuse un lac dans la terre : eau en bandes et écume de la côte, plage de trois pixels autour. */
export function carveLake(relief: Relief, lake: Lake): void {
  const inLake = (x: number, y: number) => {
    const dx = x - lake.x;
    const dy = y - lake.y;
    const wobble = 1 + 0.08 * Math.sin(3 * Math.atan2(dy, dx) + 1);
    return (dx / (lake.radiusX * wobble)) ** 2 + (dy / lake.radiusY) ** 2 < 1;
  };
  const box = boxAround(lake.x, lake.y, lake.radiusX + 6, lake.radiusY + 6);
  const isWater = (x: number, y: number) => inLake(x, y) || !relief.isLand(x, y);
  const toLand = distanceTo(box, (x, y) => !isWater(x, y), 32);
  const toWater = distanceTo(box, isWater, 3);
  for (let j = 0; j < box.h; j++) {
    for (let i = 0; i < box.w; i++) {
      const x = box.x0 + i;
      const y = box.y0 + j;
      if (inLake(x, y)) {
        relief.setWater(x, y, seaColor(relief, x, y, toLand[j * box.w + i] ?? 0).color);
        continue;
      }
      const shore = toWater[j * box.w + i] ?? 0;
      if (relief.isLand(x, y) && shore <= 3) {
        relief.setLand(x, y, shore === 1 ? SAND_DARK : SAND);
      }
    }
  }
}

/** Pixels d'un lac à combler, au plus : au-delà, ce n'est plus un lac mais la mer. */
const LAKE_LIMIT = 4000;
/** Largeur de plage à repeindre autour du lac comblé. */
const LAKE_SHORE = 5;
/** Passes de lissage du terrain gagné : la pente des bords gagne le milieu. */
const LAKE_RELAX_STEPS = 400;

/** L'altitude du milieu de chaque bande de la rampe, pour relire un terrain déjà peint. */
const LEVEL_HEIGHTS = PALETTE.map((_, level) => {
  const low = LIMITS[level - 1] ?? 0;
  return (low + (LIMITS[level] ?? low + 800)) / 2;
});

/** Comble le lac qui contient ce point : le terrain des bords se prolonge jusqu'au milieu, plage comprise. */
export function fillLake(relief: Relief, { x: seedX, y: seedY }: { x: number; y: number }): void {
  const key = (x: number, y: number): string => `${x},${y}`;
  const start: readonly [number, number] = [Math.round(seedX), Math.round(seedY)];
  if (relief.isLand(...start)) {
    throw new Error(`pas de lac en (${start})`);
  }
  const lake = new Map([[key(...start), start]]);
  for (const [x, y] of lake.values()) {
    for (const next of [
      [x + 1, y],
      [x - 1, y],
      [x, y + 1],
      [x, y - 1],
    ] as const) {
      if (!relief.isLand(...next)) {
        lake.set(key(...next), next);
      }
    }
    if (lake.size > LAKE_LIMIT) {
      throw new Error(`l'eau en (${start}) n'est pas un lac`);
    }
  }
  const spots = [...lake.values()];
  const xs = spots.map(([x]) => x);
  const ys = spots.map(([, y]) => y);
  const margin = LAKE_SHORE + 2;
  const box: Box = {
    x0: Math.min(...xs) - margin,
    y0: Math.min(...ys) - margin,
    w: Math.max(...xs) - Math.min(...xs) + 2 * margin + 1,
    h: Math.max(...ys) - Math.min(...ys) + 2 * margin + 1,
  };
  const distance = distanceTo(box, (x, y) => lake.has(key(x, y)), LAKE_SHORE);
  const repainted = (index: number): boolean => (distance[index] ?? 0) <= LAKE_SHORE;
  let height: Float32Array = new Float32Array(box.w * box.h);
  for (let index = 0; index < height.length; index++) {
    const x = box.x0 + (index % box.w);
    const y = box.y0 + Math.floor(index / box.w);
    height[index] = repainted(index) ? LOWLAND : (relief.landHeight(x, y) ?? LOWLAND);
  }
  for (let step = 0; step < LAKE_RELAX_STEPS; step++) {
    const smooth = blur(height, box.w, box.h, 1.6);
    height = height.map((value, index) => (repainted(index) ? (smooth[index] ?? value) : value));
  }
  const levels = height.map((value, index) =>
    levelOf(
      value *
        (1 +
          0.3 * (relief.noise(box.x0 + (index % box.w), Math.floor(index / box.w), 9, 71) - 0.5)),
    ),
  );
  for (let index = 0; index < height.length; index++) {
    if (!repainted(index)) {
      continue;
    }
    const x = box.x0 + (index % box.w);
    const y = box.y0 + Math.floor(index / box.w);
    const level = levels[index] ?? 0;
    const contour = levels[index - 1] !== level || levels[index - box.w] !== level;
    const tone = contour && relief.checker(x, y) ? 2 : 1;
    relief.setLand(x, y, PALETTE[level]?.[tone] ?? SAND);
  }
}

/** Portée de la mer à repeindre autour d'une côte avancée. */
const SHORE_REACH = 34;

/** Avance la côte sur la mer dans un ovale : une plaine basse sous une ville que le prototype pose à cheval sur l'eau. */
export function raiseShore(relief: Relief, shore: Lake): void {
  const inShore = (x: number, y: number) =>
    ((x - shore.x) / shore.radiusX) ** 2 + ((y - shore.y) / shore.radiusY) ** 2 < 1;
  const box = boxAround(shore.x, shore.y, shore.radiusX + SHORE_REACH, shore.radiusY + SHORE_REACH);
  const before = distanceTo(box, (x, y) => relief.isLand(x, y), 1);
  const wasLand = (x: number, y: number): boolean =>
    before[(y - box.y0) * box.w + x - box.x0] === 0;
  const gained = (x: number, y: number): boolean => inShore(x, y) && !wasLand(x, y);
  const toGained = distanceTo(box, gained, LAKE_SHORE);
  const coast = distanceTo(box, (x, y) => !wasLand(x, y) && !gained(x, y), 4);
  const height = Float32Array.from(toGained, (_, index) => {
    const x = box.x0 + (index % box.w);
    const y = box.y0 + Math.floor(index / box.w);
    return coast[index] === 0 ? 0 : (relief.landHeight(x, y) ?? LOWLAND);
  });
  const colorAt = terrainColors(relief, box, height, coast);
  for (let j = 0; j < box.h; j++) {
    for (let i = 0; i < box.w; i++) {
      const index = j * box.w + i;
      if (coast[index] !== 0 && (toGained[index] ?? 0) <= LAKE_SHORE) {
        relief.setLand(box.x0 + i, box.y0 + j, colorAt(i, j));
      }
    }
  }
  reshoreSea(relief, box, wasLand);
}
