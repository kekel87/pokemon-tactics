/**
 * Peint la terre entière d'une zone de la carte du monde (`map-zones.ts`), ses régions soudées et la mer tout autour,
 * et plante les forêts hors de leurs cadres. Dans son cadre, une région garde le terrain de `build-<région>-terrain`.
 *
 * Usage : pnpm build-zone-terrain europe|unova|alola --out <dossier>   (les tuiles y restent en cache)
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { CloudBank } from "../packages/app/src/adventure/world-map/cloud-bank.js";
import {
  ALOLA,
  EUROPE,
  type MapZone,
  UNOVA,
  WORLD_MAP_SCALE,
} from "../packages/app/src/adventure/world-map/map-zones.js";
import { AdventureRegionId } from "../packages/data/src/index.js";
import {
  type Ellipse,
  plantForests,
  type SketchField,
  type SketchPiece,
  sketchField,
  type TerrainSketch,
  writeLayers,
} from "./sketch-terrain.js";
import {
  ALOLA_FRAME,
  ALOLA_SKETCH,
  EUROPE_NEIGHBOURS,
  GALAR_FRAME,
  GALAR_SKETCH,
  KALOS_FRAME,
  KALOS_SKETCH,
  PALDEA_FRAME,
  PALDEA_SKETCH,
  UNOVA_FRAME,
  UNOVA_SKETCH,
} from "./world-map-frame.js";
import { valueNoise } from "./world-map-relief.js";

const ROOT = resolve(import.meta.dirname, "..");

/** Ce que la terre d'une région déborde de son cadre, en pixels de calque, avant de finir en côte. */
interface Overflow {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

interface ZoneRegion {
  readonly frame: { readonly width: number; readonly height: number };
  readonly sketch: TerrainSketch;
  /** La graine de `build-<région>-terrain`. */
  readonly seed: number;
  /** Absent, la région est déjà entourée de mer, ou de `neighbours`. */
  readonly overflow?: Overflow;
  /** Les pays voisins, tout autour dans la zone, avec leurs vraies côtes : les nuages en cachent le bout. */
  readonly neighbours?: {
    readonly drowned: readonly Ellipse[];
    readonly islets: readonly Ellipse[];
  };
}

const REGIONS: Partial<Record<AdventureRegionId, ZoneRegion>> = {
  [AdventureRegionId.Unova]: {
    frame: UNOVA_FRAME,
    sketch: UNOVA_SKETCH,
    seed: 329,
    overflow: { left: 200, top: 200, right: 170, bottom: 90 },
  },
  [AdventureRegionId.Kalos]: {
    frame: KALOS_FRAME,
    sketch: KALOS_SKETCH,
    seed: 330,
    neighbours: EUROPE_NEIGHBOURS,
  },
  [AdventureRegionId.Alola]: { frame: ALOLA_FRAME, sketch: ALOLA_SKETCH, seed: 331 },
  [AdventureRegionId.Galar]: {
    frame: GALAR_FRAME,
    sketch: GALAR_SKETCH,
    seed: 332,
    // L'Irlande.
    overflow: { left: 400, top: 150, right: 0, bottom: 50 },
  },
  [AdventureRegionId.Paldea]: { frame: PALDEA_FRAME, sketch: PALDEA_SKETCH, seed: 333 },
};

const ZONES: Readonly<Record<string, MapZone>> = { europe: EUROPE, unova: UNOVA, alola: ALOLA };

/** La même esquisse, son cadre élargi : ses ellipses suivent. */
function widened(sketch: TerrainSketch & SketchPiece, { left, top }: Overflow): TerrainSketch {
  const moved = <T extends Ellipse>(area: T): T => ({ ...area, x: area.x + left, y: area.y + top });
  return {
    ...sketch,
    x: sketch.x - left / sketch.scale,
    y: sketch.y - top / sketch.scale,
    peaks: sketch.peaks.map(moved),
    islets: sketch.islets.map(moved),
    ...(sketch.desert === undefined ? {} : { desert: moved(sketch.desert) }),
    ...(sketch.drowned === undefined ? {} : { drowned: sketch.drowned.map(moved) }),
  };
}

const inEllipse = (x: number, y: number, area: Ellipse, grown: number): boolean =>
  Math.hypot((x - area.x) / area.radiusX, (y - area.y) / area.radiusY) < grown;

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { out: { type: "string" } },
});
const [name = ""] = positionals;
const zone = ZONES[name];
if (zone === undefined || values.out === undefined) {
  throw new Error(
    `Usage : pnpm build-zone-terrain ${Object.keys(ZONES).join("|")} --out <dossier>`,
  );
}
const { out } = values;
mkdirSync(out, { recursive: true });

/** Un terrain posé dans la zone : son coin, et où il a le droit d'être de la terre. */
interface Placed {
  readonly field: SketchField;
  readonly x: number;
  readonly y: number;
  readonly allows: (x: number, y: number) => boolean;
}

/** La côte où finit une terre qui déborde : retrait moyen, rayon des coins, et trois échelles de découpe. */
const COAST = {
  depth: 62,
  corner: 260,
  cuts: [
    { cell: 170, height: 190, seed: 80 },
    { cell: 61, height: 70, seed: 81 },
    { cell: 19, height: 24, seed: 82 },
  ],
};
/** Distance au bord d'un rectangle aux coins arrondis, négative dehors. */
function insideRounded(x: number, y: number, width: number, height: number): number {
  const fromX = Math.min(x, width - 1 - x);
  const fromY = Math.min(y, height - 1 - y);
  const { corner } = COAST;
  return fromX < corner && fromY < corner
    ? corner - Math.hypot(corner - fromX, corner - fromY)
    : Math.min(fromX, fromY);
}
/** Un pays voisin revient là où une région l'avait noyé : les deux côtes s'y rejoignent. */
const JOINED = 1.12;

const inFrame = ({ frame }: Pick<ZoneRegion, "frame">, x: number, y: number): boolean =>
  x >= 0 && y >= 0 && x < frame.width && y < frame.height;

const placed = [...zone.corners].map(([id, corner]) => {
  const region = REGIONS[id];
  if (region === undefined) {
    throw new Error(`${id} n'a pas d'esquisse`);
  }
  return { id, corner, region };
});

/** Là où aucune autre région n'a son cadre, ou l'a laissé à la mer pour celle-ci. */
const isFreeOf =
  (others: typeof placed) =>
  (x: number, y: number): boolean =>
    others.every(({ corner, region }) => {
      const [localX, localY] = [x - corner.x, y - corner.y];
      return (
        !inFrame(region, localX, localY) ||
        region.sketch.drowned?.some((area) => inEllipse(localX, localY, area, JOINED)) === true
      );
    });

const fields: Placed[] = [];
const outer: Placed[] = [];
for (const { corner, region } of placed) {
  const { frame, sketch, seed, overflow, neighbours } = region;
  fields.push({
    field: await sketchField({ frame, sketch, seed, out }),
    ...corner,
    allows: (x, y) => inFrame(region, x, y),
  });
  if ("islands" in sketch) {
    continue;
  }
  const isFree = isFreeOf(placed.filter((other) => other.region !== region));
  if (neighbours !== undefined) {
    const { drowned, islets, ...around } = widened(sketch, {
      left: corner.x,
      top: corner.y,
      right: 0,
      bottom: 0,
    });
    outer.push({
      field: await sketchField({
        frame: zone,
        sketch: {
          ...around,
          drowned: [...(drowned ?? []), ...neighbours.drowned],
          islets: [...islets, ...neighbours.islets],
          // Une zone entière au zoom d'une région : trois mille tuiles pour rien.
          elevationZoom: 8,
        },
        seed,
        out,
      }),
      x: 0,
      y: 0,
      allows: (x, y) => !inFrame(region, x - corner.x, y - corner.y) && isFree(x, y),
    });
  }
  if (overflow === undefined) {
    continue;
  }
  const width = frame.width + overflow.left + overflow.right;
  const height = frame.height + overflow.top + overflow.bottom;
  const origin = { x: corner.x - overflow.left, y: corner.y - overflow.top };
  outer.push({
    field: await sketchField({
      frame: { width, height },
      sketch: widened(sketch, overflow),
      seed,
      out,
    }),
    ...origin,
    allows: (x, y) => {
      // La côte n'atteint jamais le bord, qui la couperait droit.
      const shore = 8 + valueNoise(x, y, 47, 83) * 60 + valueNoise(x, y, 13, 84) * 16;
      const ragged = COAST.cuts.reduce(
        (sum, { cell, height: cut, seed: cutSeed }) =>
          sum + (valueNoise(x, y, cell, cutSeed) - 0.5) * cut,
        0,
      );
      return (
        insideRounded(x, y, width, height) >= Math.max(COAST.depth + ragged, shore) &&
        !inFrame(region, x - overflow.left, y - overflow.top) &&
        isFree(x + origin.x, y + origin.y)
      );
    },
  });
}

/** Le terrain qui fait la terre de ce point, les régions d'abord. */
const ownerAt = (x: number, y: number): Placed | undefined =>
  [...fields, ...outer].find(
    (place) => place.allows(x - place.x, y - place.y) && place.field.land(x - place.x, y - place.y),
  );
const width = zone.width;
const owners = Array.from({ length: width * zone.height }, (_, index) =>
  ownerAt(index % width, Math.floor(index / width)),
);
const at = (x: number, y: number): Placed | undefined =>
  x < 0 || y < 0 || x >= width || y >= zone.height ? undefined : owners[y * width + x];
const read = <T>(
  x: number,
  y: number,
  nowhere: T,
  of: (field: SketchField, x: number, y: number) => T,
): T => {
  const owner = at(x, y);
  return owner === undefined ? nowhere : of(owner.field, x - owner.x, y - owner.y);
};

/** Autour d'une couture, où lire à qui est la terre : deux esquisses n'y ont pas la même altitude. */
const SEAM_PROBES = [8, 16, 24, 32].flatMap((radius) =>
  Array.from({ length: 12 }, (_, step) => {
    const angle = ((step + radius / 16) * Math.PI) / 6;
    return [Math.round(Math.cos(angle) * radius), Math.round(Math.sin(angle) * radius)] as const;
  }),
);

/** L'altitude, fondue d'une esquisse à l'autre de part et d'autre de leur couture. */
function blendedAltitude(x: number, y: number): number {
  const own = at(x, y);
  if (own === undefined) {
    return 0;
  }
  const shares = new Map([[own, 1]]);
  for (const [dx, dy] of SEAM_PROBES) {
    const owner = at(x + dx, y + dy);
    // Hors de son cadre, une esquisse n'a pas d'altitude.
    if (owner !== undefined && inFrame({ frame: owner.field }, x - owner.x, y - owner.y)) {
      shares.set(owner, (shares.get(owner) ?? 0) + 1);
    }
  }
  let [sum, total] = [0, 0];
  for (const [owner, share] of shares) {
    sum += owner.field.altitude(x - owner.x, y - owner.y) * share;
    total += share;
  }
  return sum / total;
}

const first = fields[0]?.field;
if (first === undefined) {
  throw new Error(`${name} n'a pas de région`);
}
const whole: SketchField = {
  width,
  height: zone.height,
  land: (x, y) => at(x, y) !== undefined,
  altitude: blendedAltitude,
  desert: (x, y) => read(x, y, false, (field, localX, localY) => field.desert(localX, localY)),
  forest: (x, y) => read(x, y, false, (field, localX, localY) => field.forest(localX, localY)),
  speciesAt: (x, y) =>
    read(x, y, "sapin", (field, localX, localY) => field.speciesAt(localX, localY)),
  inland: (x, y, margin) =>
    [-margin, margin].every(
      (shift) => at(x + shift, y) !== undefined && at(x, y + shift) !== undefined,
    ),
  random: first.random,
};
await writeLayers(whole, out);

// Les régions ont leurs arbres (`build-world-map`) : ne manquent que ceux d'à côté, là où les nuages les laissent voir.
const clouds = zone.clouds === undefined ? undefined : new CloudBank(zone.clouds);
const trees = plantForests({
  ...whole,
  forest: (x, y) =>
    outer.some((place) => place === at(x, y)) && clouds?.hides(x, y) !== true && whole.forest(x, y),
});
const constant = `${name.toUpperCase()}_FORESTS`;
const forests = resolve(ROOT, `packages/app/src/adventure/world-map/${name}-forests.ts`);
if (trees.length > 0) {
  const flat = trees.flatMap(([x, y, species]) => [
    x * WORLD_MAP_SCALE,
    y * WORLD_MAP_SCALE,
    species,
  ]);
  writeFileSync(
    forests,
    `// Généré par scripts/build-zone-terrain.ts, ne pas éditer.

/** Les forêts hors du cadre des régions : pied de l'arbre en pixels de carte et essence, à la suite. */
export const ${constant}: readonly number[] = JSON.parse("[${flat.join(",")}]");
`,
  );
  execFileSync("pnpm", ["exec", "biome", "format", "--write", forests], { stdio: "ignore" });
}
process.stdout.write(
  `${name} : ${width} × ${zone.height}, ${trees.length} arbres hors des cadres\n`,
);
