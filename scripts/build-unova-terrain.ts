/**
 * Peint le terrain d'Unys (plan 329), que le prototype P10 n'a pas : ses calques d'eau et de terre et ses arbres,
 * aux formats du P10, pour `build-world-map` et `pack-world-map`.
 *
 * Sources :
 *   - la côte, celle de l'esquisse P07c (hors git) : la carte du jeu posée sur New York, Volucité sur Manhattan ;
 *   - l'altitude, le modèle de terrain Terrarium (AWS Open Data, le même que le P10), exagérée ×`EXAGGERATION`,
 *     car les collines de New York sont basses à cette échelle ;
 *   - les forêts, l'occupation du sol MODIS (classes IGBP, NASA GIBS) : un arbre ne pousse que là où il y en a ;
 *   - le Désert Délassant et la montagne de la Route Victoire, que New York n'a pas, à leur place du jeu.
 *
 * Usage : pnpm build-unova-terrain --out <dossier>   (les tuiles y restent en cache)
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import sharp from "sharp";
import { createPrng } from "../packages/core/src/utils/prng.js";
import { UNOVA_FRAME, UNOVA_SKETCH } from "./world-map-frame.js";
import { paintTerrain, type ReliefLayer } from "./world-map-relief.js";

const ROOT = resolve(import.meta.dirname, "..");
const { values } = parseArgs({
  options: {
    out: { type: "string" },
    sketch: { type: "string", default: resolve(ROOT, UNOVA_SKETCH.landLayer) },
  },
});
if (values.out === undefined) {
  throw new Error("Usage : pnpm build-unova-terrain --out <dossier>");
}
const OUT = values.out;
const { width, height } = UNOVA_FRAME;

const EXAGGERATION = 2.4;
/** Degrés par pixel de calque ; le nord en haut. */
const KM_PER_PIXEL = UNOVA_SKETCH.kmPerPixel / UNOVA_SKETCH.scale;
const LATITUDE_KM = 111.2;
const { anchor } = UNOVA_SKETCH;
const LONGITUDE_KM = LATITUDE_KM * Math.cos((anchor.latitude * Math.PI) / 180);

/** La place d'un pixel de calque dans la projection des tuiles, de 0 à 1. */
function mercator(x: number, y: number): readonly [number, number] {
  const sketchX = UNOVA_SKETCH.x + x / UNOVA_SKETCH.scale;
  const sketchY = UNOVA_SKETCH.y + y / UNOVA_SKETCH.scale;
  const longitude =
    anchor.longitude + ((sketchX - anchor.x) * UNOVA_SKETCH.kmPerPixel) / LONGITUDE_KM;
  const latitude =
    ((anchor.latitude - ((sketchY - anchor.y) * UNOVA_SKETCH.kmPerPixel) / LATITUDE_KM) * Math.PI) /
    180;
  return [(longitude + 180) / 360, (1 - Math.asinh(Math.tan(latitude)) / Math.PI) / 2];
}

type Sample = (x: number, y: number) => readonly [number, number, number];

/** Une mosaïque de tuiles 256 × 256 au zoom `zoom`, gardées en cache dans le dossier de sortie. */
async function tiles(
  name: string,
  zoom: number,
  url: (x: number, y: number) => string,
): Promise<Sample> {
  const size = 2 ** zoom;
  const [west, north] = mercator(0, 0).map((value) => Math.floor(value * size)) as [number, number];
  const [east, south] = mercator(width, height).map((value) => Math.floor(value * size)) as [
    number,
    number,
  ];
  const cache = resolve(OUT, "tuiles");
  mkdirSync(cache, { recursive: true });
  const loaded = new Map<string, Buffer>();
  for (let ty = north; ty <= south; ty++) {
    for (let tx = west; tx <= east; tx++) {
      const file = resolve(cache, `${name}-${zoom}-${tx}-${ty}.png`);
      if (!existsSync(file)) {
        const response = await fetch(url(tx, ty));
        if (!response.ok) {
          throw new Error(`${response.status} ${url(tx, ty)}`);
        }
        writeFileSync(file, Buffer.from(await response.arrayBuffer()));
      }
      loaded.set(`${tx},${ty}`, await sharp(file).ensureAlpha().raw().toBuffer());
    }
  }
  return (x, y) => {
    const [mx, my] = mercator(x, y);
    const px = Math.floor(mx * size * 256);
    const py = Math.floor(my * size * 256);
    const tile = loaded.get(`${Math.floor(px / 256)},${Math.floor(py / 256)}`);
    const offset = ((py % 256) * 256 + (px % 256)) * 4;
    return [tile?.[offset] ?? 0, tile?.[offset + 1] ?? 0, tile?.[offset + 2] ?? 0];
  };
}

/** La terre de l'esquisse à l'échelle de la carte : adoucie, ses îlots rectangulaires reprennent une côte. */
async function sketchLand(): Promise<(x: number, y: number) => number> {
  const { x, y, scale } = UNOVA_SKETCH;
  const { data } = await sharp(readFileSync(values.sketch))
    .ensureAlpha()
    .extractChannel(3)
    .extract({
      left: x,
      top: y,
      width: Math.floor(width / scale),
      height: Math.floor(height / scale),
    })
    .resize(width, height, { fit: "fill" })
    .blur(4.5)
    .raw()
    .toBuffer({ resolveWithObject: true });
  return (px, py) => (data[py * width + px] ?? 0) / 255;
}

const inEllipse = (
  x: number,
  y: number,
  area: {
    readonly x: number;
    readonly y: number;
    readonly radiusX: number;
    readonly radiusY: number;
  },
): number => Math.hypot((x - area.x) / area.radiusX, (y - area.y) / area.radiusY);

const terrarium = await tiles(
  "terrarium",
  9,
  (x, y) => `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/9/${x}/${y}.png`,
);
const landCover = await tiles(
  "igbp",
  8,
  (x, y) =>
    `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_Combined_L3_IGBP_Land_Cover_Type_Annual/default/2022-01-01/GoogleMapsCompatible_Level8/8/${y}/${x}.png`,
);
const sketch = await sketchLand();
const random = createPrng(329);
const wobble = Array.from({ length: Math.ceil(width / 6 + 2) * Math.ceil(height / 6 + 2) }, random);
/** Un bruit lissé, maille de six pixels, pour rendre une côte aux bords droits de l'esquisse. */
const noise = (x: number, y: number): number => {
  const columns = Math.ceil(width / 6 + 2);
  const [gx, gy] = [Math.floor(x / 6), Math.floor(y / 6)];
  const [fx, fy] = [x / 6 - gx, y / 6 - gy];
  const at = (i: number, j: number): number => wobble[j * columns + i] ?? 0.5;
  return (
    (at(gx, gy) * (1 - fx) + at(gx + 1, gy) * fx) * (1 - fy) +
    (at(gx, gy + 1) * (1 - fx) + at(gx + 1, gy + 1) * fx) * fy
  );
};

const land = (x: number, y: number): boolean => {
  if (x < 0 || y < 0 || x >= width || y >= height) {
    return false;
  }
  const rough = (noise(x, y) - 0.5) * 0.45;
  return (
    sketch(x, y) > 0.5 + rough ||
    UNOVA_SKETCH.islets.some((islet) => inEllipse(x, y, islet) + rough < 1)
  );
};
const isDesert = (x: number, y: number): boolean =>
  inEllipse(x, y, UNOVA_SKETCH.desert) + (noise(x, y) - 0.5) * 0.35 < 1;
const altitude = (x: number, y: number): number => {
  const [r, g, b] = terrarium(x, y);
  const real = Math.max(0, r * 256 + g + b / 256 - 32768) * EXAGGERATION;
  const peak = UNOVA_SKETCH.victoryRoad;
  const slope = Math.max(0, 1 - inEllipse(x, y, peak));
  return Math.max(real, real * 0.7 + peak.altitude * slope ** 0.8);
};

const layers = paintTerrain({ width, height, land, altitude, desert: isDesert });
mkdirSync(resolve(OUT, "layers"), { recursive: true });
const save = (file: string, { data }: ReliefLayer): Promise<unknown> =>
  sharp(data, { raw: { width, height, channels: 4 } })
    .png()
    .toFile(resolve(OUT, "layers", file));
await save("01-eau.png", layers.water);
await save("02-terre.png", layers.land);

/** Les classes IGBP boisées, par leur teinte dans la légende de GIBS → l'essence. */
const FORESTS: Readonly<Record<string, string>> = {
  "33,138,33": "sapin",
  "49,204,49": "sapin",
  "152,204,49": "feuillu",
  "150,250,150": "feuillu-rond",
  "141,186,141": "sapin",
};
const SPECIES = ["sapin-enneige", "sapin", "feuillu", "feuillu-rond", "palmier"];
const TREE_SPACING = 12;
/** Des bosquets, comme au P10 : la part d'une forêt où des arbres sont dessinés. */
const inGrove = (x: number, y: number): boolean => noise(x / 7, y / 7) > 0.7;
/** Au-dessus, la roche (limite des arbres du P10). */
const TREE_LINE = 1900;
const TREE_SCALE = 1;
const trees: [number, number, number, number][] = [];
for (let y = TREE_SPACING; y < height; y += TREE_SPACING) {
  for (let x = TREE_SPACING; x < width; x += TREE_SPACING) {
    const px = Math.round(x + (random() - 0.5) * TREE_SPACING * 0.8);
    const py = Math.round(y + (random() - 0.5) * TREE_SPACING * 0.8);
    const species = FORESTS[landCover(px, py).join(",")];
    const inland = [-4, 4].every((shift) => land(px + shift, py) && land(px, py + shift));
    if (
      species !== undefined &&
      inland &&
      inGrove(px, py) &&
      !isDesert(px, py) &&
      altitude(px, py) < TREE_LINE
    ) {
      trees.push([px, py, SPECIES.indexOf(species), TREE_SCALE]);
    }
  }
}
writeFileSync(
  resolve(OUT, "japon.json"),
  JSON.stringify({ sprites_arbres: SPECIES, arbres: trees, noeuds: [], aretes: [] }),
);
process.stdout.write(
  `${width} × ${height}, ${trees.length} arbres, ${KM_PER_PIXEL} km/px → ${OUT}\n`,
);
