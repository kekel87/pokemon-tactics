/**
 * Le planisphère du mode Aventure : la Terre entière, peinte comme les cartes des régions (`terrain-painter.ts`).
 * L'Europe de l'Ouest, le Japon et Hawaï, où sont les régions, y sont vus à la loupe, sans couture. Une fois peint, il
 * sert à choisir une région et défile sous le Pokémon pendant le voyage.
 *
 * Sources : l'altitude Terrarium (AWS Open Data) et l'occupation du sol MODIS (classes IGBP, NASA GIBS).
 *
 * Usage : tsx scripts/build-planisphere.ts --out <dossier>   (les tuiles y restent en cache)
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import sharp from "sharp";
import { paintTerrain } from "./terrain-painter.js";

const FOLDER = resolve(import.meta.dirname, "../packages/app/public/assets/world-map");
const WIDTH = 1920;
const HEIGHT = 1080;
const COLOURS = 128;
/** Le Japon au milieu : le bord coupe l'Atlantique, au ras du Brésil. */
const WEST = -34.7;
/** Haut de l'image, en ordonnée de Mercator. */
const TOP = 2.2;
const RADIANS_PER_PIXEL = (2 * Math.PI) / WIDTH;

type Point = readonly [number, number];

const project = (longitude: number, latitude: number): Point => [
  (((longitude - WEST + 360) % 360) * Math.PI) / 180 / RADIANS_PER_PIXEL,
  (TOP - Math.asinh(Math.tan((latitude * Math.PI) / 180))) / RADIANS_PER_PIXEL,
];
const unproject = (x: number, y: number): Point => [
  WEST + (x * RADIANS_PER_PIXEL * 180) / Math.PI,
  (Math.atan(Math.sinh(TOP - y * RADIANS_PER_PIXEL)) * 180) / Math.PI,
];

/** Une loupe : `power` fois plus grand au centre, et rien de changé au bord. */
interface Lens {
  readonly center: Point;
  readonly radius: number;
  readonly power: number;
}
const LENSES: readonly Lens[] = [
  { center: project(137, 37.5), radius: 270, power: 3.4 },
  { center: project(-1, 47.5), radius: 178, power: 2.1 },
  { center: project(-157.3, 20.6), radius: 62, power: 2.6 },
  { center: project(-74.5, 41.5), radius: 90, power: 1.35 },
];

/** Le point de la carte sans loupe qui se voit en (x, y). */
function throughLens(x: number, y: number): Point {
  for (const { center, radius, power } of LENSES) {
    const [dx, dy] = [x - center[0], y - center[1]];
    const share = Math.hypot(dx, dy) / radius;
    if (share < 1) {
      const factor = 1 / power + (1 - 1 / power) * share * share;
      return [center[0] + dx * factor, center[1] + dy * factor];
    }
  }
  return [x, y];
}

/** Où tombe un lieu réel, loupes comprises : la loupe s'inverse par dichotomie. */
function placed(longitude: number, latitude: number): Point {
  const [x, y] = project(longitude, latitude);
  for (const { center, radius, power } of LENSES) {
    const [dx, dy] = [x - center[0], y - center[1]];
    const wanted = Math.hypot(dx, dy) / radius;
    if (wanted > 0 && wanted < 1) {
      let [low, high] = [0, 1];
      for (let step = 0; step < 30; step++) {
        const middle = (low + high) / 2;
        if (middle * (1 / power + (1 - 1 / power) * middle * middle) < wanted) {
          low = middle;
        } else {
          high = middle;
        }
      }
      return [center[0] + (dx * low) / wanted, center[1] + (dy * low) / wanted];
    }
  }
  return [x, y];
}

const { values } = parseArgs({ options: { out: { type: "string" } } });
if (values.out === undefined) {
  throw new Error("Usage : tsx scripts/build-planisphere.ts --out <dossier>");
}
const CACHE = resolve(values.out, "tuiles");

type Rgb = readonly [number, number, number];

/** Le monde entier au zoom `zoom`, un seul tampon ; les tuiles restent en cache. */
async function worldTiles(
  name: string,
  zoom: number,
  url: (x: number, y: number) => string,
): Promise<(px: number, py: number) => Rgb> {
  mkdirSync(CACHE, { recursive: true });
  const side = 2 ** zoom;
  const size = side * 256;
  const world = Buffer.alloc(size * size * 3);
  for (let ty = 0; ty < side; ty++) {
    for (let tx = 0; tx < side; tx++) {
      const file = resolve(CACHE, `${name}-${zoom}-${tx}-${ty}.png`);
      if (!existsSync(file)) {
        const response = await fetch(url(tx, ty));
        if (!response.ok) {
          throw new Error(`${response.status} ${url(tx, ty)}`);
        }
        writeFileSync(file, Buffer.from(await response.arrayBuffer()));
      }
      const tile = await sharp(readFileSync(file)).removeAlpha().raw().toBuffer();
      for (let row = 0; row < 256; row++) {
        world.set(
          tile.subarray(row * 768, (row + 1) * 768),
          ((ty * 256 + row) * size + tx * 256) * 3,
        );
      }
    }
  }
  return (px, py) => {
    const column = ((px % size) + size) % size;
    const offset = (Math.min(size - 1, Math.max(0, py)) * size + column) * 3;
    return [world[offset] ?? 0, world[offset + 1] ?? 0, world[offset + 2] ?? 0];
  };
}

const ELEVATION_ZOOM = 4;
const elevationTiles = await worldTiles(
  "terrarium",
  ELEVATION_ZOOM,
  (x, y) =>
    `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${ELEVATION_ZOOM}/${x}/${y}.png`,
);
const COVER_ZOOM = 3;
const coverTiles = await worldTiles(
  "igbp",
  COVER_ZOOM,
  (x, y) =>
    `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_Combined_L3_IGBP_Land_Cover_Type_Annual/default/2022-01-01/GoogleMapsCompatible_Level8/${COVER_ZOOM}/${y}/${x}.png`,
);

/** La place d'un lieu dans les tuiles, en pixels. */
function tilePixel(longitude: number, latitude: number, zoom: number): Point {
  const size = 2 ** zoom * 256;
  return [
    ((longitude + 180) / 360) * size,
    ((1 - Math.asinh(Math.tan((latitude * Math.PI) / 180)) / Math.PI) / 2) * size,
  ];
}

function elevationAt(longitude: number, latitude: number): number {
  const [x, y] = tilePixel(longitude, latitude, ELEVATION_ZOOM);
  const [left, top] = [Math.floor(x - 0.5), Math.floor(y - 0.5)];
  const [fx, fy] = [x - 0.5 - left, y - 0.5 - top];
  const at = (dx: number, dy: number): number => {
    const [r, g, b] = elevationTiles(left + dx, top + dy);
    return r * 256 + g + b / 256 - 32768;
  };
  return (
    (at(0, 0) * (1 - fx) + at(1, 0) * fx) * (1 - fy) + (at(0, 1) * (1 - fx) + at(1, 1) * fx) * fy
  );
}

/** Les classes IGBP qui changent le sol, par leur teinte dans la légende de GIBS. */
const Cover = {
  Water: "134,202,227",
  Ice: "255,255,255",
  Barren: "191,191,189",
  OpenShrubs: "245,222,179",
} as const;
const FORESTS: ReadonlySet<string> = new Set([
  "33,138,33",
  "49,204,49",
  "152,204,49",
  "150,250,150",
  "141,186,141",
]);

function coverAt(longitude: number, latitude: number): string {
  const [x, y] = tilePixel(longitude, latitude, COVER_ZOOM);
  return coverTiles(Math.floor(x), Math.floor(y)).join(",");
}

/** La Grande-Bretagne seule, sans l'Irlande ni le continent. */
function isBritain(longitude: number, latitude: number): boolean {
  if (latitude < 49.8 || latitude > 61 || longitude < -8 || longitude > 2) {
    return false;
  }
  const isIreland = longitude < -5.4 && latitude < 55.4;
  const isContinent = longitude > 1.45 && latitude < 51.15;
  return !(isIreland || isContinent);
}
/** Galar est la Grande-Bretagne la tête en bas, comme sur sa carte. */
const BRITAIN_MIDDLE = 54.6;

/** Le lieu réel peint à cette longitude et cette latitude ; `null` : la mer. */
function source(longitude: number, latitude: number): Point | null {
  const turned: Point = [longitude, 2 * BRITAIN_MIDDLE - latitude];
  if (isBritain(...turned) && elevationAt(...turned) > 0) {
    return turned;
  }
  return isBritain(longitude, latitude) ? null : [longitude, latitude];
}

interface Ground {
  readonly land: boolean;
  readonly altitude: number;
  readonly desert: boolean;
  readonly forest: boolean;
}
const SEA: Ground = { land: false, altitude: 0, desert: false, forest: false };

function groundAt(x: number, y: number): Ground {
  const real = source(...unproject(...throughLens(x + 0.5, y + 0.5)));
  if (real === null) {
    return SEA;
  }
  const latitude = real[1];
  const cover = coverAt(...real);
  const elevation = elevationAt(...real);
  const isLake = cover === Cover.Water && elevation > 60 && elevation < 500;
  const isPolder = cover !== Cover.Water && elevation > -12;
  if (isLake || !(elevation > 1 || isPolder)) {
    return SEA;
  }
  // Un plateau de 4 000 m serait tout blanc : au-dessus de 1 500 m, l'altitude compte moins.
  const eased = elevation < 1500 ? elevation : 1500 + (elevation - 1500) * 0.42;
  const isIce = cover === Cover.Ice && Math.abs(latitude) > 55;
  return {
    land: true,
    altitude: isIce ? 3000 + elevation * 0.3 : Math.max(0, eased),
    desert:
      elevation < 1900 &&
      (cover === Cover.Barren || (cover === Cover.OpenShrubs && latitude < -18 && latitude > -33)),
    forest: FORESTS.has(cover),
  };
}

const ground: Ground[] = [];
for (let y = 0; y < HEIGHT; y++) {
  for (let x = 0; x < WIDTH; x++) {
    ground.push(groundAt(x, y));
  }
}
const at = (x: number, y: number): Ground => ground[y * WIDTH + x] ?? SEA;

const layers = paintTerrain({
  width: WIDTH,
  height: HEIGHT,
  land: (x, y) => at(x, y).land,
  altitude: (x, y) => at(x, y).altitude,
  desert: (x, y) => at(x, y).desert,
  forest: (x, y) => at(x, y).forest,
});
const raw = { raw: { width: WIDTH, height: HEIGHT, channels: 4 as const } };
const land = await sharp(layers.land.data, raw).png().toBuffer();
const painted = await sharp(layers.water.data, raw)
  .composite([{ input: land }])
  .removeAlpha()
  .png({ palette: true, colours: COLOURS, dither: 0 })
  .toBuffer();
writeFileSync(`${FOLDER}/planisphere.png`, painted);
process.stdout.write(`planisphere.png : ${Math.round(painted.length / 1024)} Ko\n`);

/** Où chaque région se pose : à recopier dans `world-places.ts`. */
const REGIONS: Readonly<Record<string, Point>> = {
  kanto: [139.6, 36],
  johto: [135.6, 34.8],
  hoenn: [130.9, 32.3],
  sinnoh: [142.8, 43.4],
  unova: [-74.3, 41.2],
  kalos: [2.3, 47.6],
  alola: [-157, 20.8],
  galar: [-1.6, 54.8],
  paldea: [-4, 40],
};
for (const [region, [longitude, latitude]] of Object.entries(REGIONS)) {
  const [x, y] = placed(longitude, latitude);
  process.stdout.write(`  ${region}: [${Math.round(x)}, ${Math.round(y)}],\n`);
}
