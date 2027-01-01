/**
 * Peint le terrain d'une région que le prototype P10 n'a pas (plans 329 et 330) : ses calques d'eau et de terre et ses
 * arbres, aux formats du P10, pour `build-world-map` et `pack-world-map`.
 *
 * Sources :
 *   - la côte, celle de l'esquisse P07c (hors git), posée sur son pays réel par `anchor` ;
 *   - l'altitude, le modèle de terrain Terrarium (AWS Open Data, le même que le P10), exagérée ×`exaggeration` ;
 *   - les forêts, l'occupation du sol MODIS (classes IGBP, NASA GIBS), et des bois tirés au bruit là où le pays réel
 *     n'est que champs ;
 *   - `islands`, pour un archipel : chaque île posée sur la sienne, puis rapprochée des autres ;
 *   - `desert` et `peaks`, ce que le jeu a et que le pays réel n'a pas, à leur place du jeu.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import sharp from "sharp";
import { createPrng } from "../packages/core/src/utils/prng.js";
import { paintTerrain, type Terrain } from "./terrain-painter.js";
import { type ReliefLayer, valueNoise } from "./world-map-relief.js";

const ROOT = resolve(import.meta.dirname, "..");

const SPECIES = ["sapin-enneige", "sapin", "feuillu", "feuillu-rond", "palmier"];

export interface Ellipse {
  readonly x: number;
  readonly y: number;
  readonly radiusX: number;
  readonly radiusY: number;
}

/** Où l'esquisse se trouve dans le monde réel. */
interface Placing {
  readonly kmPerPixel: number;
  /** Un point de l'esquisse dont on connaît la place réelle. */
  readonly anchor: {
    readonly x: number;
    readonly y: number;
    readonly longitude: number;
    readonly latitude: number;
  };
  /** Le pays réel est retourné : son sud est en haut de l'esquisse (Galar). */
  readonly southUp?: true;
}

/** Un morceau de l'esquisse, posé sur la carte. */
export interface SketchPiece extends Placing {
  /** Son coin dans l'esquisse. */
  readonly x: number;
  readonly y: number;
  /** Pixels de calque par pixel d'esquisse. */
  readonly scale: number;
  readonly exaggeration: number;
  /** Une terre dessinée autrement, à l'ouest de l'abscisse `until` de l'esquisse (l'Irlande, elle, à l'endroit). */
  readonly west?: Placing & { readonly until: number };
}

/** Un morceau qui n'occupe qu'une part de la carte, en pixels de calque. */
export interface IslandPiece extends SketchPiece {
  readonly area: {
    readonly left: number;
    readonly top: number;
    readonly width: number;
    readonly height: number;
  };
}

/** L'esquisse d'une région : la part que la carte en garde, ou ses îles, rapprochées pour réduire la mer. */
export type TerrainSketch = TerrainLook &
  (SketchPiece | { readonly islands: readonly IslandPiece[] });

interface TerrainLook {
  /** Le calque de terre de l'esquisse. */
  readonly landLayer: string;
  /** Zoom des tuiles d'altitude, 9 sinon : plus haut pour une petite île. */
  readonly elevationZoom?: number;
  /** Des arbres ne poussent que là où un bruit de 0 à 1 dépasse ce seuil. */
  readonly groves: number;
  /** Les zones qui suivent sont en pixels de calque. */
  readonly desert?: Ellipse;
  /** Les montagnes que le pays réel n'a pas. */
  readonly peaks: readonly (Ellipse & { readonly altitude: number })[];
  /** Les îlots que l'esquisse n'a pas ou à peine. */
  readonly islets: readonly Ellipse[];
  /** Les terres d'une autre région, laissées à la mer. */
  readonly drowned?: readonly Ellipse[];
  /** Des palmiers près de la mer. */
  readonly tropical?: true;
}

/** Un terrain calculé, avant d'être peint : chaque fonction se lit en pixels de calque. */
export interface SketchField extends Terrain {
  /** L'essence d'un arbre planté là. */
  readonly speciesAt: (x: number, y: number) => string;
  /** Terre à `margin` pixels à la ronde. */
  readonly inland: (x: number, y: number, margin: number) => boolean;
  readonly random: () => number;
}

/** Calcule le terrain d'une esquisse ; les tuiles restent en cache dans `out`. */
export async function sketchField({
  frame: { width, height },
  sketch: SKETCH,
  seed,
  out: OUT,
  landLayer = resolve(ROOT, SKETCH.landLayer),
}: {
  readonly frame: { readonly width: number; readonly height: number };
  readonly sketch: TerrainSketch;
  /** Graine du tirage des côtes et des arbres. */
  readonly seed: number;
  readonly out: string;
  readonly landLayer?: string;
}): Promise<SketchField> {
  const LATITUDE_KM = 111.2;
  const pieces: readonly IslandPiece[] =
    "islands" in SKETCH
      ? SKETCH.islands
      : [{ ...SKETCH, area: { left: 0, top: 0, width, height } }];

  /** La place d'un pixel de calque dans la projection des tuiles, de 0 à 1 ; le nord en haut. */
  function mercator(piece: IslandPiece, x: number, y: number): readonly [number, number] {
    const { area, scale, west } = piece;
    const sketchX = piece.x + (x - area.left) / scale;
    const sketchY = piece.y + (y - area.top) / scale;
    const placing = west !== undefined && sketchX < west.until ? west : piece;
    const { anchor, kmPerPixel } = placing;
    const longitudeKm = LATITUDE_KM * Math.cos((anchor.latitude * Math.PI) / 180);
    const longitude = anchor.longitude + ((sketchX - anchor.x) * kmPerPixel) / longitudeKm;
    const southward = ((sketchY - anchor.y) * kmPerPixel) / LATITUDE_KM;
    const latitude =
      ((anchor.latitude + (placing.southUp === true ? southward : -southward)) * Math.PI) / 180;
    return [(longitude + 180) / 360, (1 - Math.asinh(Math.tan(latitude)) / Math.PI) / 2];
  }

  /** Les bandes d'un morceau qui se placent chacune d'un bloc, de leur bord gauche à leur bord droit. */
  function spans(piece: IslandPiece): readonly (readonly [IslandPiece, number, number])[] {
    const { left, width: across } = piece.area;
    const right = left + across;
    const cut = piece.west && Math.ceil(left + (piece.west.until - piece.x) * piece.scale);
    return cut === undefined || cut <= left || cut >= right
      ? [[piece, left, right]]
      : [
          [piece, left, cut - 1],
          [piece, cut, right],
        ];
  }

  const pieceAt = (x: number, y: number): IslandPiece | undefined =>
    pieces.find(
      ({ area }) =>
        x >= area.left && y >= area.top && x < area.left + area.width && y < area.top + area.height,
    );

  type Sample = (x: number, y: number) => readonly [number, number, number];

  /** Une mosaïque de tuiles 256 × 256 au zoom `zoom`, gardées en cache dans le dossier de sortie. */
  async function tiles(
    name: string,
    zoom: number,
    url: (x: number, y: number) => string,
  ): Promise<Sample> {
    const size = 2 ** zoom;
    const cache = resolve(OUT, "tuiles");
    mkdirSync(cache, { recursive: true });
    const loaded = new Map<string, Buffer>();
    const tileOf = (value: number): number => Math.floor(value * size);
    for (const [piece, left, right] of pieces.flatMap(spans)) {
      const { top, height: down } = piece.area;
      const [west, first] = mercator(piece, left, top);
      const [east, last] = mercator(piece, right, top + down);
      const [north, south] = [Math.min(first, last), Math.max(first, last)];
      for (let ty = tileOf(north); ty <= tileOf(south); ty++) {
        for (let tx = tileOf(west); tx <= tileOf(east); tx++) {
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
    }
    return (x, y) => {
      const piece = pieceAt(x, y);
      if (piece === undefined) {
        return [0, 0, 0];
      }
      const [mx, my] = mercator(piece, x, y);
      const px = Math.floor(mx * size * 256);
      const py = Math.floor(my * size * 256);
      const tile = loaded.get(`${Math.floor(px / 256)},${Math.floor(py / 256)}`);
      const offset = ((py % 256) * 256 + (px % 256)) * 4;
      return [tile?.[offset] ?? 0, tile?.[offset + 1] ?? 0, tile?.[offset + 2] ?? 0];
    };
  }

  /** La terre de l'esquisse à l'échelle de la carte : adoucie, ses îlots rectangulaires reprennent une côte. */
  async function sketchLand(): Promise<(x: number, y: number) => number> {
    const layers = new Map<IslandPiece, Buffer>();
    for (const piece of pieces) {
      const { x, y, scale, area } = piece;
      const source = sharp(readFileSync(landLayer));
      const { width: sketchWidth = 0, height: sketchHeight = 0 } = await source.metadata();
      const wanted = {
        left: Math.round(x),
        top: Math.round(y),
        width: Math.floor(area.width / scale),
        height: Math.floor(area.height / scale),
      };
      const left = Math.max(0, wanted.left);
      const top = Math.max(0, wanted.top);
      const right = Math.min(sketchWidth, wanted.left + wanted.width);
      const bottom = Math.min(sketchHeight, wanted.top + wanted.height);
      const cut = await source
        .ensureAlpha()
        .extractChannel(3)
        .extract({ left, top, width: right - left, height: bottom - top })
        // Hors de l'esquisse, ce qu'elle a à son bord continue.
        .extend({
          left: left - wanted.left,
          top: top - wanted.top,
          right: wanted.left + wanted.width - right,
          bottom: wanted.top + wanted.height - bottom,
          extendWith: "copy",
        })
        .png()
        .toBuffer();
      const { data } = await sharp(cut)
        .extractChannel(0)
        .resize(area.width, area.height, { fit: "fill" })
        .blur(4.5)
        .raw()
        .toBuffer({ resolveWithObject: true });
      layers.set(piece, data);
    }
    return (px, py) => {
      const piece = pieceAt(px, py);
      if (piece === undefined) {
        return 0;
      }
      const { left, top, width: across } = piece.area;
      return (layers.get(piece)?.[(py - top) * across + (px - left)] ?? 0) / 255;
    };
  }

  const inEllipse = (x: number, y: number, area: Ellipse): number =>
    Math.hypot((x - area.x) / area.radiusX, (y - area.y) / area.radiusY);

  const ELEVATION_ZOOM = SKETCH.elevationZoom ?? 9;
  const terrarium = await tiles(
    "terrarium",
    ELEVATION_ZOOM,
    (x, y) =>
      `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${ELEVATION_ZOOM}/${x}/${y}.png`,
  );
  const landCover = await tiles(
    "igbp",
    8,
    (x, y) =>
      `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_Combined_L3_IGBP_Land_Cover_Type_Annual/default/2022-01-01/GoogleMapsCompatible_Level8/8/${y}/${x}.png`,
  );
  const sketch = await sketchLand();
  const random = createPrng(seed);
  const wobble = Array.from(
    { length: Math.ceil(width / 6 + 2) * Math.ceil(height / 6 + 2) },
    random,
  );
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

  /** Une crête par ligne où le bruit passe par son milieu, sur deux mailles : de 0,3 en vallée à 1,2 en crête. */
  const ridge = (x: number, y: number): number => {
    const crest = (cell: number): number => 1 - Math.abs(2 * noise(x / cell, y / cell) - 1);
    return 0.3 + 0.55 * crest(3) + 0.35 * crest(1.5);
  };

  /** Le bruit d'une côte se compte en rayons : au-delà de 34 pixels, il la réduirait en miettes. */
  const roughShare = ({ radiusX, radiusY }: Ellipse): number =>
    Math.min(1, 34 / Math.min(radiusX, radiusY));

  const land = (x: number, y: number): boolean => {
    if (x < 0 || y < 0 || x >= width || y >= height) {
      return false;
    }
    if (SKETCH.drowned?.some((area) => inEllipse(x, y, area) < 1)) {
      return false;
    }
    const rough = (noise(x, y) - 0.5) * 0.45;
    return (
      sketch(x, y) > 0.5 + rough ||
      SKETCH.islets.some((islet) => inEllipse(x, y, islet) + rough * roughShare(islet) < 1)
    );
  };
  const isDesert = (x: number, y: number): boolean =>
    SKETCH.desert !== undefined && inEllipse(x, y, SKETCH.desert) + (noise(x, y) - 0.5) * 0.35 < 1;
  const altitude = (x: number, y: number): number => {
    const [r, g, b] = terrarium(x, y);
    const real = Math.max(0, r * 256 + g + b / 256 - 32768) * (pieceAt(x, y)?.exaggeration ?? 1);
    const ridges = ridge(x, y);
    const foot = 0.6 + 0.8 * noise(x / 2.5, y / 2.5);
    const raised = SKETCH.peaks.map((peak) => {
      const slope = Math.max(0, 1 - inEllipse(x, y, peak) * foot);
      return real * 0.7 + peak.altitude * slope ** 0.8 * ridges;
    });
    return Math.max(real, ...raised);
  };

  /** Les classes IGBP boisées, par leur teinte dans la légende de GIBS → l'essence. */
  const FORESTS: Readonly<Record<string, string>> = {
    "33,138,33": "sapin",
    "49,204,49": "sapin",
    "152,204,49": "feuillu",
    "150,250,150": "feuillu-rond",
    "141,186,141": "sapin",
  };
  /** Au-dessus, la roche. */
  const TREE_LINE = 1350;
  const SNOW_LINE = 2300;
  /** Un sapin est enneigé si la neige est à côté. */
  const nearSnow = (x: number, y: number): boolean =>
    [-20, 20].some(
      (shift) => altitude(x + shift, y) > SNOW_LINE || altitude(x, y + shift) > SNOW_LINE,
    );
  const isForest = (x: number, y: number): boolean => {
    const high = altitude(x, y);
    if (high > TREE_LINE || isDesert(x, y)) {
      return false;
    }
    const wood = valueNoise(x, y, 70, 91) + valueNoise(x, y, 24, 92) * 0.55 - 0.775;
    const covered = FORESTS[landCover(x, y).join(",")] !== undefined;
    return (covered && noise(x / 7, y / 7) > SKETCH.groves) || wood > 0.17 + high / 9000;
  };
  const inland = (x: number, y: number, margin: number): boolean =>
    [-margin, margin].every((shift) => land(x + shift, y) && land(x, y + shift));
  const speciesAt = (x: number, y: number): string => {
    if (SKETCH.tropical === true && !inland(x, y, 24)) {
      return "palmier";
    }
    if (nearSnow(x, y)) {
      return "sapin-enneige";
    }
    const cover = FORESTS[landCover(x, y).join(",")];
    return cover ?? (altitude(x, y) > 600 || valueNoise(x, y, 48, 93) < 0.5 ? "sapin" : "feuillu");
  };

  return {
    width,
    height,
    land,
    altitude,
    desert: isDesert,
    forest: isForest,
    speciesAt,
    inland,
    random,
  };
}

/** Peint un terrain et écrit ses deux calques dans `out/layers`. */
export async function writeLayers(terrain: Terrain, out: string): Promise<void> {
  const { width, height } = terrain;
  const layers = paintTerrain(terrain);
  mkdirSync(resolve(out, "layers"), { recursive: true });
  const save = (file: string, { data }: ReliefLayer): Promise<unknown> =>
    sharp(data, { raw: { width, height, channels: 4 } })
      .png()
      .toFile(resolve(out, "layers", file));
  await save("01-eau.png", layers.water);
  await save("02-terre.png", layers.land);
}

/** Les arbres des forêts d'un terrain, en quinconce : pied en pixels de calque et essence. */
export function plantForests({
  width,
  height,
  inland,
  forest,
  speciesAt,
  random,
}: SketchField): [number, number, number][] {
  const TREE_COLUMN = 11;
  const TREE_ROW = 8;
  const trees: [number, number, number][] = [];
  for (let row = 1; row * TREE_ROW < height - TREE_ROW; row++) {
    for (let x = 8 + (row % 2) * 5; x < width - 8; x += TREE_COLUMN) {
      const px = Math.round(x + (random() - 0.5) * 6);
      const py = Math.round(row * TREE_ROW + (random() - 0.5) * 4);
      const gap = random() < 0.12;
      if (!gap && inland(px, py, 8) && forest(px, py)) {
        trees.push([px, py, SPECIES.indexOf(speciesAt(px, py))]);
      }
    }
  }
  return trees;
}

/** `region` : le nom des commandes. */
export async function buildSketchTerrain({
  region,
  ...options
}: {
  readonly region: string;
  readonly frame: { readonly width: number; readonly height: number };
  readonly sketch: TerrainSketch;
  readonly seed: number;
}): Promise<void> {
  const { values } = parseArgs({
    options: { out: { type: "string" }, sketch: { type: "string" } },
  });
  if (values.out === undefined) {
    throw new Error(`Usage : pnpm build-${region}-terrain --out <dossier>`);
  }
  const { out } = values;
  const field = await sketchField({
    ...options,
    out,
    ...(values.sketch === undefined ? {} : { landLayer: values.sketch }),
  });
  await writeLayers(field, out);
  const trees = plantForests(field).map((tree) => [...tree, 1]);
  writeFileSync(
    resolve(out, "japon.json"),
    JSON.stringify({ sprites_arbres: SPECIES, arbres: trees, noeuds: [], aretes: [] }),
  );
  process.stdout.write(`${field.width} × ${field.height}, ${trees.length} arbres → ${out}\n`);
}
