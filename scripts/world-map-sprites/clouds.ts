/**
 * Nuages de la carte du monde (plan 253) : chaque nuage est une union de disques (« bouffées ») à fond plat,
 * éclairée en haut à gauche, contour lavande, corps blanc cassé chaud un peu transparent. Les bouffées de devant
 * (les plus basses) gardent un liseré d'ombre sur celles de derrière, comme les nuages P10.
 */
import { createSprite, hex, type Rgba, type Sprite, setPixel } from "./sprite-kit.js";

const BODY_ALPHA = 217;
const TONES = {
  light: hex("#fcf9f2", BODY_ALPHA),
  mid: hex("#efebe6", BODY_ALPHA),
  shade: hex("#d8d3e0", BODY_ALPHA),
  deep: hex("#c0bad0", BODY_ALPHA),
  outline: hex("#9c96b8", 230),
} as const satisfies Record<string, Rgba>;

interface Puff {
  x: number;
  y: number;
  r: number;
}

interface CloudShape {
  puffs: readonly Puff[];
  bottom: number;
}

const SHAPES: Record<string, CloudShape> = {
  "cloud-1": {
    bottom: 13,
    puffs: [
      { x: 7, y: 10, r: 4 },
      { x: 15, y: 8, r: 5.5 },
      { x: 26, y: 7, r: 6.5 },
      { x: 38, y: 8, r: 5.5 },
      { x: 48, y: 9, r: 5 },
      { x: 56, y: 10, r: 4.5 },
    ],
  },
  "cloud-2": {
    bottom: 42,
    puffs: [
      { x: 30, y: 19, r: 14 },
      { x: 48, y: 16, r: 15 },
      { x: 15, y: 30, r: 11 },
      { x: 62, y: 27, r: 12 },
      { x: 38, y: 31, r: 11 },
      { x: 72, y: 35, r: 7 },
      { x: 8, y: 37, r: 6 },
    ],
  },
  "cloud-3": {
    bottom: 11,
    puffs: [
      { x: 11, y: 6, r: 5 },
      { x: 6, y: 8, r: 4 },
      { x: 16, y: 8, r: 3.5 },
    ],
  },
  "cloud-4": {
    bottom: 22,
    puffs: [
      { x: 20, y: 10, r: 9 },
      { x: 31, y: 12, r: 8 },
      { x: 9, y: 15, r: 7 },
      { x: 39, y: 17, r: 5 },
    ],
  },
  "cloud-5": {
    bottom: 24,
    puffs: [
      { x: 20, y: 11, r: 10 },
      { x: 43, y: 10, r: 10 },
      { x: 10, y: 17, r: 7.5 },
      { x: 32, y: 16, r: 7.5 },
      { x: 53, y: 17, r: 7 },
    ],
  },
  "cloud-6": {
    bottom: 9,
    puffs: [
      { x: 11, y: 5, r: 4 },
      { x: 18, y: 5, r: 4.5 },
      { x: 5, y: 6, r: 3 },
      { x: 25, y: 6, r: 3 },
    ],
  },
};

function buildCloud({ puffs, bottom }: CloudShape): Sprite {
  const width = Math.ceil(Math.max(...puffs.map((p) => p.x + p.r))) + 2;
  const height = bottom;
  const inside = (p: Puff, x: number, y: number) =>
    (x - p.x) ** 2 + (y - p.y) ** 2 <= p.r * (p.r + 0.8);
  /** Bouffée visible en (x, y) : la plus basse (centre le plus bas) qui contient le point, -1 si aucune. */
  const front = (x: number, y: number): number => {
    if (y > bottom - 1 || y < 0 || x < 0 || x >= width) {
      return -1;
    }
    let best = -1;
    puffs.forEach((p, i) => {
      if (inside(p, x, y) && (best === -1 || p.y > (puffs[best]?.y ?? 0))) {
        best = i;
      }
    });
    return best;
  };
  const cloud = createSprite(width, height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const index = front(x, y);
      if (index === -1) {
        continue;
      }
      const puff = puffs[index];
      if (!puff) {
        continue;
      }
      const neighbours = [front(x + 1, y), front(x - 1, y), front(x, y + 1), front(x, y - 1)];
      if (neighbours.includes(-1)) {
        setPixel(cloud, x, y, TONES.outline);
        continue;
      }
      const behindEdge = neighbours.some((n) => n !== index && (puffs[n]?.y ?? 0) < puff.y);
      const lightDistance =
        ((x - (puff.x - 0.35 * puff.r)) ** 2 + (y - (puff.y - 0.45 * puff.r)) ** 2) / puff.r ** 2;
      let tone: Rgba =
        lightDistance < 0.45 ? TONES.light : lightDistance < 1.1 ? TONES.mid : TONES.shade;
      if (behindEdge) {
        tone = TONES.shade;
      }
      if (y >= bottom - 2 || front(x, y + 2) === -1) {
        tone = TONES.deep;
      }
      setPixel(cloud, x, y, tone);
    }
  }
  return cloud;
}

export function buildClouds(): Record<string, Sprite> {
  return Object.fromEntries(Object.entries(SHAPES).map(([id, shape]) => [id, buildCloud(shape)]));
}
