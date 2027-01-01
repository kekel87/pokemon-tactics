/**
 * La mer de nuages qui cache la terre au bord d'une zone : des cumulus du même dessin que les nuages qui passent,
 * semés sur une grille qui se répète tous les `CLOUD_PERIOD`. Loin du front, la mer de nuages est donc un motif sans
 * raccord ; près du front, chaque case se peint à part. Tout est en pixels de calque.
 */

/** Contour de la mer de nuages, fermé, bien au-delà de ce qu'un écran montre. */
export type CloudFront = readonly (readonly [x: number, y: number])[];

/** Côté d'une case peinte, et côté du motif. */
export const CLOUD_CELL = 512;
const CLOUD_PERIOD = 2048;

/** Ce qu'une case montre : rien, le motif, ou un bord peint pour elle. */
export const CloudCell = { Clear: "clear", Solid: "solid", Edge: "edge" } as const;
export type CloudCell = (typeof CloudCell)[keyof typeof CloudCell];

/** Une teinte RGBA telle qu'un `Uint32Array` l'écrit dans une image. */
const rgba = (red: number, green: number, blue: number, alpha = 255): number =>
  new Uint32Array(new Uint8Array([red, green, blue, alpha]).buffer)[0] ?? 0;

/** Les teintes des sprites `cloud-<n>`, de la lumière au contour ; zéro, rien. */
const TONES = [
  0,
  rgba(252, 249, 242),
  rgba(239, 235, 230),
  rgba(216, 211, 224),
  rgba(192, 186, 208),
  rgba(156, 150, 184),
] as const;
const OUTLINE = 5;
/** Jusqu'où vont les trois premières teintes, en rayons de boule depuis son côté éclairé. */
const TONE_LIMITS = { light: 0.68, pale: 0.92, shaded: 1.14 } as const;
/** Le bas d'un nuage est à l'ombre de son sommet, en rayons. */
const BASE_SHADE = 0.55;
const SHADOW = rgba(16, 32, 64, 64);
/** L'ombre au sol, soleil au nord-ouest. */
const SHADOW_SHIFT = { x: 20, y: 30 };

/** Mesuré : au-delà de 160, aucun trou, même à 8 pixels près. */
const HIDDEN_DEPTH = 180;
/** Écart entre deux nuages, et largeur d'un nuage. */
const CLOUD_COLUMN = 64;
const CLOUD_ROW = 64;
const CLOUD_WIDTH = { min: 110, max: 300 };
/** Hauteur d'un nuage, en parts de sa largeur. */
const CLOUD_HEIGHT = 0.52;
/** Le front avance et recule d'autant, à deux échelles. */
const FRONT_WAVES = [
  { cell: 190, height: 170, seed: 11 },
  { cell: 70, height: 50, seed: 12 },
] as const;
const WAVES_REACH = FRONT_WAVES.reduce((sum, { height }) => sum + height / 2, 0);
/** Au fond des creux, une ombre de ce rayon sous chaque nuage un peu loin du front : aucun trou. */
const HOLLOW = { radius: 74, depth: 130 };
/** Profondeur où les nuages ont leur pleine taille. */
const FULL_SIZE_DEPTH = 140;

/** Un tirage de 0 à 1, toujours le même pour la même case. */
function chance(x: number, y: number, seed: number): number {
  let hash = Math.imul(x, 374_761_393) ^ Math.imul(y, 668_265_263) ^ Math.imul(seed, 974_711);
  hash = Math.imul(hash ^ (hash >>> 13), 1_274_126_177);
  return ((hash ^ (hash >>> 16)) >>> 0) / 2 ** 32;
}

function wave(x: number, y: number, cell: number, seed: number): number {
  const [column, row] = [Math.floor(x / cell), Math.floor(y / cell)];
  const ease = (share: number): number => share * share * (3 - 2 * share);
  const [shareX, shareY] = [ease(x / cell - column), ease(y / cell - row)];
  const at = (dx: number, dy: number): number => chance(column + dx, row + dy, seed);
  const top = at(0, 0) * (1 - shareX) + at(1, 0) * shareX;
  const bottom = at(0, 1) * (1 - shareX) + at(1, 1) * shareX;
  return top * (1 - shareY) + bottom * shareY - 0.5;
}

/** Distance au contour, négative dehors. */
function depthIn(front: CloudFront, x: number, y: number): number {
  let nearest = Number.POSITIVE_INFINITY;
  let inside = false;
  let [fromX, fromY] = front[front.length - 1] ?? [0, 0];
  for (const [toX, toY] of front) {
    const [dx, dy] = [toX - fromX, toY - fromY];
    const along = ((x - fromX) * dx + (y - fromY) * dy) / (dx * dx + dy * dy);
    const share = Math.min(1, Math.max(0, along));
    nearest = Math.min(nearest, Math.hypot(x - fromX - dx * share, y - fromY - dy * share));
    if (fromY > y !== toY > y && x < fromX + ((y - fromY) / dy) * dx) {
      inside = !inside;
    }
    [fromX, fromY] = [toX, toY];
  }
  return inside ? nearest : -nearest;
}

/** Un nuage : le milieu de sa base, sa largeur et la graine de ses boules. */
interface Cloud {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly depth: number;
  readonly seed: number;
}

/** Les nuages qui touchent ce carré, du nord au sud ; sans front, tous. */
function cloudsIn(left: number, top: number, size: number, front: CloudFront | null): Cloud[] {
  const { min, max } = CLOUD_WIDTH;
  const columns = CLOUD_PERIOD / CLOUD_COLUMN;
  const rows = CLOUD_PERIOD / CLOUD_ROW;
  const clouds: Cloud[] = [];
  const lastRow = Math.ceil((top + size + max * CLOUD_HEIGHT) / CLOUD_ROW);
  const lastColumn = Math.ceil((left + size + max / 2) / CLOUD_COLUMN);
  for (let row = Math.floor(top / CLOUD_ROW) - 1; row <= lastRow; row++) {
    for (
      let column = Math.floor((left - max / 2) / CLOUD_COLUMN) - 1;
      column <= lastColumn;
      column++
    ) {
      const [homeX, homeY] = [
        ((column % columns) + columns) % columns,
        ((row % rows) + rows) % rows,
      ];
      const draw = (seed: number): number => chance(homeX, homeY, seed);
      const x = (column + draw(1) * 0.9 + (row % 2) * 0.5) * CLOUD_COLUMN;
      const y = (row + draw(2)) * CLOUD_ROW;
      const width = min + draw(3) ** 1.7 * (max - min);
      const seed = homeY * columns + homeX;
      const depth =
        front === null
          ? FULL_SIZE_DEPTH
          : FRONT_WAVES.reduce(
              (sum, { cell, height, seed: waveSeed }) => sum + wave(x, y, cell, waveSeed) * height,
              depthIn(front, x, y),
            );
      if (depth > 0) {
        const grown = Math.min(1, 0.5 + (0.5 * depth) / FULL_SIZE_DEPTH);
        clouds.push({ x, y, width: width * grown, depth, seed });
      }
    }
  }
  return clouds.sort((first, second) => first.y - second.y);
}

/** Un carré de teintes, un octet par pixel. */
interface Canvas {
  readonly tones: Uint8Array;
  readonly left: number;
  readonly top: number;
  readonly size: number;
}

/** Une boule coupée à la base de son nuage, éclairée du nord-ouest. */
function paintPuff(
  { tones, left, top, size }: Canvas,
  puff: { readonly x: number; readonly y: number; readonly radius: number },
  cloud: { readonly base: number; readonly height: number },
): void {
  const { radius } = puff;
  const [centerX, centerY] = [Math.round(puff.x) - left, Math.round(puff.y) - top];
  const base = Math.round(cloud.base) - top;
  const lastY = Math.min(size - 1, base, Math.floor(centerY + radius));
  for (let y = Math.max(0, Math.ceil(centerY - radius)); y <= lastY; y++) {
    const dy = y - centerY;
    const half = Math.sqrt(radius * radius - dy * dy);
    const lastX = Math.min(size - 1, Math.floor(centerX + half));
    const shade = Math.max(0, 1 - (base - y) / (cloud.height * 0.6)) * BASE_SHADE;
    const limit = (share: number): number => (Math.max(0, share - shade) * radius) ** 2;
    const [light, pale, shaded] = [
      limit(TONE_LIMITS.light),
      limit(TONE_LIMITS.pale),
      limit(TONE_LIMITS.shaded),
    ];
    const litY = (dy + radius * 0.24) ** 2;
    for (let x = Math.max(0, Math.ceil(centerX - half)); x <= lastX; x++) {
      const lit = (x - centerX + radius * 0.24) ** 2 + litY;
      tones[y * size + x] = lit < light ? 1 : lit < pale ? 2 : lit < shaded ? 3 : 4;
    }
  }
}

/** Un nuage comme ceux qui passent : de grosses boules derrière, des petites devant, la base plate. */
function paintCloud(canvas: Canvas, { x, y, width, seed }: Cloud): void {
  const height = width * CLOUD_HEIGHT;
  const draw = (rank: number, which: number): number => chance(seed, rank, 20 + which);
  const cloud = { base: y, height };
  const backs = 2 + Math.round(draw(0, 0) * 1.2);
  for (let rank = 0; rank < backs; rank++) {
    const share = (rank + 0.5) / backs - 0.5 + (draw(rank, 1) - 0.5) * 0.16;
    const radius = height * (0.34 + draw(rank, 2) * 0.16) * (1 - Math.abs(share) * 0.5);
    paintPuff(
      canvas,
      { x: x + share * width * 0.72, y: y - height * 0.95 + radius, radius },
      cloud,
    );
  }
  const fronts = 3 + Math.round(draw(0, 3) * 2);
  for (let rank = 0; rank < fronts; rank++) {
    const share = (rank + 0.5) / fronts - 0.5 + (draw(rank, 4) - 0.5) * 0.1;
    const radius = height * (0.24 + draw(rank, 5) * 0.16) * (1.15 - Math.abs(share) * 0.9);
    paintPuff(canvas, { x: x + share * (width - radius), y: y - radius * 0.85, radius }, cloud);
  }
}

function paintHollow({ tones, left, top, size }: Canvas, { x, y, depth }: Cloud): void {
  if (depth < HOLLOW.depth) {
    return;
  }
  const { radius } = HOLLOW;
  const [centerX, centerY] = [Math.round(x) - left, Math.round(y) - top - radius / 2];
  for (let row = Math.max(0, centerY - radius); row < Math.min(size, centerY + radius); row++) {
    const half = Math.round(Math.sqrt(radius ** 2 - (row - centerY) ** 2));
    const [from, to] = [Math.max(0, centerX - half), Math.min(size, centerX + half)];
    if (to > from) {
      tones.fill(3, row * size + from, row * size + to);
    }
  }
}

/** Peint un carré de nuages et leur ombre au sol, en RGBA. */
function paintCell(left: number, top: number, front: CloudFront | null) {
  // L'ombre et le contour se lisent autour du carré.
  const margin = SHADOW_SHIFT.y + 1;
  const size = CLOUD_CELL + margin + 1;
  const canvas = {
    tones: new Uint8Array(size * size),
    left: left - margin,
    top: top - margin,
    size,
  };
  const clouds = cloudsIn(canvas.left, canvas.top, size, front);
  for (const cloud of clouds) {
    paintHollow(canvas, cloud);
  }
  for (const cloud of clouds) {
    paintCloud(canvas, cloud);
  }
  const { tones } = canvas;
  const data = new Uint8ClampedArray(CLOUD_CELL * CLOUD_CELL * 4);
  const pixels = new Uint32Array(data.buffer);
  const shadowStep = SHADOW_SHIFT.y * size + SHADOW_SHIFT.x;
  for (let y = 0; y < CLOUD_CELL; y++) {
    for (let x = 0; x < CLOUD_CELL; x++) {
      const at = (y + margin) * size + x + margin;
      const tone = tones[at] ?? 0;
      if (tone === 0) {
        if (tones[at - shadowStep] !== 0) {
          pixels[y * CLOUD_CELL + x] = SHADOW;
        }
        continue;
      }
      const isRim =
        tones[at - 1] === 0 ||
        tones[at + 1] === 0 ||
        tones[at - size] === 0 ||
        tones[at + size] === 0;
      pixels[y * CLOUD_CELL + x] = TONES[isRim ? OUTLINE : tone] ?? 0;
    }
  }
  return data;
}

/** La mer de nuages derrière un front. */
export class CloudBank {
  constructor(private readonly front: CloudFront) {}

  /** Ce que montre la case dont voici le coin. */
  cellAt(left: number, top: number): CloudCell {
    const half = CLOUD_CELL / 2;
    const depth = depthIn(this.front, left + half, top + half);
    const reach = Math.hypot(half, half) + CLOUD_WIDTH.max / 2 + WAVES_REACH;
    if (depth > reach + FULL_SIZE_DEPTH) {
      return CloudCell.Solid;
    }
    return depth < -reach - SHADOW_SHIFT.y ? CloudCell.Clear : CloudCell.Edge;
  }

  /** Une case du bord, RGBA. */
  paintEdge(left: number, top: number): Uint8ClampedArray<ArrayBuffer> {
    return paintCell(left, top, this.front);
  }

  /** Rien ne se voit plus dessous, même quand les nuages bougent. */
  hides(x: number, y: number): boolean {
    return depthIn(this.front, x, y) > HIDDEN_DEPTH;
  }
}

/** Une case du motif du large, RGBA. */
export const paintSolidCell = (left: number, top: number): Uint8ClampedArray<ArrayBuffer> =>
  paintCell(left, top, null);

/** Le rang dans le motif d'une case de la grille : deux cases de même rang sont les mêmes. */
export function cloudPatternIndex(column: number, row: number): number {
  const cells = CLOUD_PERIOD / CLOUD_CELL;
  return (((row % cells) + cells) % cells) * cells + (((column % cells) + cells) % cells);
}
