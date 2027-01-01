/**
 * Extrait la carte du monde d'une région du prototype P10 (plans 253, 322, 326, 328, 329, 330 et 331) : graphe, arbres, cadre.
 *
 * Source (hors git) : `assets-src/references/aventure/poc-carte/iterations/p10-kanto/japon.json`, produit par
 * `assets-src/poc-carte/iterations/p10-kanto/outils/kanto_p10.py`. Sortie commitée : le module TypeScript
 * `packages/data/src/adventure/<région>-map.ts`, coordonnées ramenées au cadre et agrandies ×`WORLD_MAP_SCALE`
 * (pixels de carte), chaque tracé coudé à angle droit (`elbows`). Ses forêts traversées reçoivent des arbres de plus,
 * tirés ici sur la terre et hors des tracés.
 *
 * Usage : pnpm build-world-map kanto|johto|hoenn|sinnoh|unova|kalos|alola [--sources <dossier du prototype>]
 */
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import sharp from "sharp";
import { WORLD_MAP_SCALE } from "../packages/app/src/adventure/world-map/map-zones.js";
import { PlaceStyle } from "../packages/core/src/adventure/place-style.js";
import { WorldMapEdgeKind } from "../packages/core/src/adventure/world-map-edge-kind.js";
import { WorldMapUnlock } from "../packages/core/src/adventure/world-map-unlock.js";
import { createPrng } from "../packages/core/src/utils/prng.js";
import { ALOLA_MAP } from "./world-map-alola.js";
import { P10_DIR } from "./world-map-frame.js";
import { GALAR_MAP } from "./world-map-galar.js";
import { HOENN_MAP } from "./world-map-hoenn.js";
import { JOHTO_MAP } from "./world-map-johto.js";
import { KALOS_MAP } from "./world-map-kalos.js";
import { KANTO_MAP } from "./world-map-kanto.js";
import { PALDEA_MAP } from "./world-map-paldea.js";
import type { Coordinate, Crossing, Entrance, Point, RegionMap } from "./world-map-region.js";
import { SINNOH_MAP } from "./world-map-sinnoh.js";
import { UNOVA_MAP } from "./world-map-unova.js";

const ROOT = resolve(import.meta.dirname, "..");
const { values: options, positionals } = parseArgs({
  allowPositionals: true,
  // Le dossier du prototype est hors git : un worktree lit celui du dépôt principal.
  options: { sources: { type: "string" } },
});
const REGION_MAPS: Readonly<Record<string, RegionMap>> = {
  kanto: KANTO_MAP,
  johto: JOHTO_MAP,
  hoenn: HOENN_MAP,
  sinnoh: SINNOH_MAP,
  unova: UNOVA_MAP,
  kalos: KALOS_MAP,
  alola: ALOLA_MAP,
  galar: GALAR_MAP,
  paldea: PALDEA_MAP,
};
const MAP = regionMap(positionals[0]);

function regionMap(region: string | undefined): RegionMap {
  const map = REGION_MAPS[region ?? ""];
  if (!map) {
    throw new Error(`Usage : pnpm build-world-map ${Object.keys(REGION_MAPS).join("|")}`);
  }
  return map;
}

const SOURCES = resolve(ROOT, options.sources ?? MAP.sources ?? P10_DIR);
const SOURCE = resolve(SOURCES, "japon.json");
const OUTPUT = resolve(ROOT, "packages/data/src/adventure", MAP.module);

interface SourceNode {
  id: number;
  type: "ville" | "lieu" | "etape";
  name?: string;
  region?: string;
  x: number;
  y: number;
  big?: boolean;
  style?: string;
  water?: boolean;
  route?: string;
  detail?: string;
}

interface SourceEdge {
  a: number;
  b: number;
  kind: string;
  length: number;
  points: [number, number][];
  bridge?: boolean;
  deck?: readonly Point[];
}

interface SourceMap {
  sprites_arbres: string[];
  arbres: [number, number, number, number][];
  noeuds: SourceNode[];
  aretes: SourceEdge[];
}

const TREE_SPECIES: Record<string, string> = {
  "sapin-enneige": "snowy-pine",
  sapin: "pine",
  feuillu: "broadleaf",
  "feuillu-rond": "round-broadleaf",
  palmier: "palm",
};

const EDGE_KINDS: Record<string, WorldMapEdgeKind> = {
  route: WorldMapEdgeKind.Road,
  acces: WorldMapEdgeKind.Access,
  surf: WorldMapEdgeKind.Surf,
  eau: WorldMapEdgeKind.Surf,
  tunnel: WorldMapEdgeKind.Tunnel,
};

const PLACE_STYLES: ReadonlySet<string> = new Set(Object.values(PlaceStyle));

/** Le pont d'une liaison, et la partie de son tracé qu'il porte. */
function bridgeOf(from: string, to: string): { bridge?: true; deck?: readonly Point[] } {
  const key = `${from}>${to}`;
  const deck = MAP.bridgeDecks?.[key];
  return MAP.bridges.has(key) ? { bridge: true, ...(deck === undefined ? {} : { deck }) } : {};
}

/** Les chemins à pied d'une liaison d'eau, entre un lieu et son rivage. */
function landingsOf(from: string, to: string): Pick<MapEdge, "landings"> {
  const landings = MAP.landings?.[`${from}>${to}`];
  return landings === undefined ? {} : { landings };
}

const round = (value: number): number => Math.round(value * 10) / 10;
const inFrameX = (x: number): number => round((x - MAP.frame.x) * WORLD_MAP_SCALE);
const inFrameY = (y: number): number => round((y - MAP.frame.y) * WORLD_MAP_SCALE);

/** L'opacité du calque de terre P10 : la terre est là où il est opaque. */
async function readLand(): Promise<(x: number, y: number) => boolean> {
  const { data, info } = await sharp(resolve(SOURCES, "layers", "02-terre.png"))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return (x, y) => {
    const px = Math.round(x);
    const py = Math.round(y);
    if (px < 0 || py < 0 || px >= info.width || py >= info.height) {
      return false;
    }
    return (data[(py * info.width + px) * info.channels + 3] ?? 0) > 200;
  };
}

/** Le lieu traversé dont `first` et `second` sont les deux bouts : la liaison du prototype entre eux est remplacée. */
const crossingBetween = (first: string | undefined, second: string | undefined): boolean =>
  MAP.crossings.some(
    ({ ends }) =>
      (ends[0] === first && ends[1] === second) || (ends[0] === second && ends[1] === first),
  );

/** L'id d'une salle entre les entrées d'un lieu traversé : sa clé de nom et son rang (l'entrée est la salle 1). */
const roomId = (name: string, floor: number): string => `${name}-${floor}`;

/** Le tracé d'une liaison en pixels de carte, coudes compris ; refuse tout segment oblique. */
function axisAlignedPath(key: string, from: Point, to: Point, source: readonly Point[]): Point[] {
  const elbows = MAP.elbows[key];
  const pick = (value: Coordinate, axis: 0 | 1): number =>
    value === "from" ? from[axis] : value === "to" ? to[axis] : value;
  const points: Point[] = elbows
    ? [from, ...elbows.map(([x, y]) => [pick(x, 0), pick(y, 1)] as const), to]
    : [...source];
  points.forEach((point, index) => {
    const next = points[index + 1];
    if (next && point[0] !== next[0] && point[1] !== next[1]) {
      throw new Error(`segment oblique sur ${key} : (${point}) → (${next}), ajouter un coude`);
    }
  });
  return points;
}

const distance = (first: Point, second: Point): number =>
  Math.hypot(second[0] - first[0], second[1] - first[1]);

const pathLength = (points: readonly Point[]): number =>
  points.reduce((sum, point, index) => {
    const previous = points[index - 1];
    return previous ? sum + distance(previous, point) : sum;
  }, 0);

interface MapNode {
  readonly id: string;
  readonly kind: string;
  readonly x: number;
  readonly y: number;
}

interface MapEdge {
  readonly from: string;
  readonly to: string;
  readonly kind: WorldMapEdgeKind;
  readonly unlock: WorldMapUnlock;
  readonly length: number;
  readonly points: readonly Point[];
  readonly bridge?: boolean;
  readonly deck?: readonly Point[];
  readonly landings?: readonly (readonly Point[])[];
}

/** Distance le long de `path` jusqu'à `at`, qui doit être sur le tracé (segments alignés sur les axes). */
function distanceAlong(path: readonly Point[], at: Point): number {
  let walked = 0;
  for (let index = 0; index + 1 < path.length; index++) {
    const start = path[index] as Point;
    const end = path[index + 1] as Point;
    const within = (axis: 0 | 1): boolean =>
      at[axis] >= Math.min(start[axis], end[axis]) && at[axis] <= Math.max(start[axis], end[axis]);
    if (within(0) && within(1)) {
      return walked + distance(start, at);
    }
    walked += distance(start, end);
  }
  throw new Error(`point hors du tracé : (${at})`);
}

/**
 * Remplace un lieu traversé par ses salles : bouts gardés, entrées, salles du milieu, liaisons coupées
 * le long du tracé (`Crossing`), à pied dans une forêt, sous terre dans une grotte.
 */
function applyCrossing(
  crossing: Crossing,
  map: { readonly nodes: readonly MapNode[]; readonly edges: readonly MapEdge[] },
): { nodes: MapNode[]; edges: MapEdge[] } {
  const { name, style, ends, removed, corners, entrances, steps } = crossing;
  const position = (id: string): Point => {
    const node = map.nodes.find((candidate) => candidate.id === id);
    if (!node) {
      throw new Error(`${name} : nœud introuvable ${id}`);
    }
    return [node.x, node.y];
  };
  const start = position(ends[0]);
  const end = position(ends[1]);
  const path = [start, ...corners, end];
  const [first, last] = entrances.mouths;
  const floors = steps.length + 2;
  const taken = new Map(
    entrances.mouths.flatMap(({ id, at }) => (typeof at === "string" ? [[at, id]] : [])),
  );
  const room = (id: string, [x, y]: Point, floor: number, entrance: boolean) => ({
    id,
    kind: "step",
    x,
    y,
    name,
    style,
    floor,
    floors,
    ...(entrance ? { entrance } : {}),
  });
  const mouthAt = ({ at }: Entrance): Point => (typeof at === "string" ? position(at) : at);
  const rooms: MapNode[] = [
    room(first.id, mouthAt(first), 1, true),
    ...steps.map((at, index) => room(roomId(name, index + 2), at, index + 2, false)),
    room(last.id, mouthAt(last), floors, true),
  ];
  const outside = ends.filter((id) => !taken.has(id));
  const stops = [
    ...(taken.has(ends[0]) ? [] : [{ id: ends[0], x: start[0], y: start[1] }]),
    ...rooms,
    ...(taken.has(ends[1]) ? [] : [{ id: ends[1], x: end[0], y: end[1] }]),
  ].map(({ id, x, y }) => ({ id, at: [x, y] as const, along: distanceAlong(path, [x, y]) }));
  const inside = style === PlaceStyle.Forest ? WorldMapEdgeKind.Road : WorldMapEdgeKind.Tunnel;
  const links = stops.slice(1).map((stop, index): MapEdge => {
    const previous = stops[index] ?? stop;
    if (stop.along <= previous.along) {
      throw new Error(`${name} : ${stop.id} n'est pas après ${previous.id} sur le tracé`);
    }
    const outer = outside.includes(previous.id) || outside.includes(stop.id);
    const kind = outer ? entrances.outside : inside;
    const between = path.filter((point) => {
      const along = distanceAlong(path, point);
      return along > previous.along && along < stop.along;
    });
    const points = axisAlignedPath(`${previous.id}>${stop.id}`, previous.at, stop.at, [
      previous.at,
      ...between,
      stop.at,
    ]);
    return {
      from: previous.id,
      to: stop.id,
      kind,
      unlock: kind === WorldMapEdgeKind.Surf ? WorldMapUnlock.Surf : WorldMapUnlock.Start,
      length: round(pathLength(points)),
      points,
      ...bridgeOf(previous.id, stop.id),
    };
  });
  const gone = new Set([...removed, ...taken.keys()]);
  const kept = map.edges
    .filter((edge) => !removed.includes(edge.from) && !removed.includes(edge.to))
    .map((edge) => ({
      ...edge,
      from: taken.get(edge.from) ?? edge.from,
      to: taken.get(edge.to) ?? edge.to,
    }));
  return {
    nodes: [...map.nodes.filter((node) => !gone.has(node.id)), ...rooms],
    edges: [...kept, ...links],
  };
}

/**
 * Arbres ajoutés aux forêts (pixels de carte) : serrés le long du chemin, plus
 * clairsemés en s'éloignant, jusque sous l'icône de la forêt (dessinée par-dessus), jamais sur un tracé.
 */
const FOREST = {
  /** Demi-largeur de la forêt de part et d'autre de la route, et son étendue au nord et au sud du nœud. */
  halfWidth: 78,
  north: 70,
  south: 62,
  /** Pas de la grille tirée au hasard, en pixels de carte. */
  spacing: 9,
  /** Écart à un tracé, en plus de la demi-largeur de l'arbre la plus grande (vue au zoom ×2). */
  pathGap: 3,
  /** Écart au rond d'une étape. */
  stepGap: 9,
  species: ["sapin", "feuillu", "feuillu-rond", "sapin"],
} as const;

/** Demi-largeur et hauteur d'un arbre en pixels de carte au zoom ×2, où il paraît le plus gros (3 pixels de sprite pour 2). */
const TREE_FOOTPRINT: Readonly<Record<string, readonly [number, number]>> = {
  sapin: [18, 41],
  feuillu: [12, 53],
  "feuillu-rond": [12, 33],
};

/** Rayon du rond d'une étape, en pixels de carte au zoom ×2. */
const STEP_DOT_RADIUS = 5;

/** Étapes et entrées des lieux traversés sur la terre, la Grotte Taupiqueur de part et d'autre de la baie. */
function checkCrossingsOnLand(onLand: (x: number, y: number) => boolean): void {
  for (const { name, steps, entrances } of MAP.crossings) {
    const placed = entrances.mouths.flatMap(({ at }) => (typeof at === "string" ? [] : [at]));
    for (const [x, y] of [...steps, ...placed]) {
      if (!onLand(x, y)) {
        throw new Error(`${name} : (${x}, ${y}) hors de la terre`);
      }
    }
  }
}

/**
 * Un arbre du prototype qui cacherait une salle d'un lieu traversé, entrée posée par coordonnées comprise (vu au
 * zoom ×2, où il paraît le plus gros).
 */
function hidesCrossingStep(x: number, y: number, species: string): boolean {
  const [halfWidth, height] = TREE_FOOTPRINT[species] ?? TREE_FOOTPRINT.sapin ?? [18, 41];
  return MAP.crossings.some(({ steps, entrances }) =>
    [...steps, ...entrances.mouths.flatMap(({ at }) => (typeof at === "string" ? [] : [at]))].some(
      ([stepX, stepY]) =>
        Math.abs(stepX - x) <= halfWidth + STEP_DOT_RADIUS &&
        stepY >= y - height - STEP_DOT_RADIUS &&
        stepY <= y + STEP_DOT_RADIUS,
    ),
  );
}

/** Un arbre qui touche un tracé : sa boîte, élargie de l'écart, en coupe un segment. */
const touchesPath = (
  edges: readonly MapEdge[],
  x: number,
  y: number,
  [half, height]: readonly [number, number],
): boolean =>
  edges.some((edge) =>
    edge.points.some((point, index) => {
      const next = edge.points[index + 1];
      if (!next) {
        return false;
      }
      const gap = FOREST.pathGap;
      return (
        Math.max(point[0], next[0]) > x - half - gap &&
        Math.min(point[0], next[0]) < x + half + gap &&
        Math.max(point[1], next[1]) > y - height - gap &&
        Math.min(point[1], next[1]) < y + gap
      );
    }),
  );

/** Un arbre qui gênerait une ville ou un lieu : il monte au-dessus de son pied, d'où plus de place au sud. */
function crowdsNode(nodes: readonly MapNode[], x: number, y: number): boolean {
  return nodes.some((node) => {
    const [side, up, down] = node.kind === "town" ? [88, 56, 88] : [36, 36, 60];
    return Math.abs(x - node.x) < side && y > node.y - up && y < node.y + down;
  });
}

/** Des arbres de plus dans une forêt qu'on traverse, sur la terre, hors des tracés et des étapes (pixels de carte). */
function forestTrees(
  forest: Crossing,
  sourceTrees: readonly string[],
  nodes: readonly MapNode[],
  edges: readonly MapEdge[],
  land: (x: number, y: number) => boolean,
  treeScale: number,
): [number, number, number, number][] {
  // Centrée sur la salle du milieu de la forêt.
  const center = nodes.find((node) => node.id === roomId(forest.name, 2));
  if (!center) {
    throw new Error(`salle du milieu introuvable : ${forest.name}`);
  }
  const nearStep = (x: number, y: number): boolean =>
    nodes.some(
      (node) => node.kind === "step" && Math.hypot(node.x - x, node.y - y) < FOREST.stepGap,
    );
  const random = createPrng(253);
  const added: [number, number, number, number][] = [];
  for (let y = center.y - FOREST.north; y <= center.y + FOREST.south; y += FOREST.spacing * 0.6) {
    for (let dx = -FOREST.halfWidth; dx <= FOREST.halfWidth; dx += FOREST.spacing) {
      const x = center.x + dx + (random() - 0.5) * FOREST.spacing * 0.8;
      const footY = y + (random() - 0.5) * FOREST.spacing * 0.5;
      // Serrée le long de la route, la forêt s'éclaircit vers ses bords.
      const edge = Math.max(
        Math.abs(x - center.x) / FOREST.halfWidth,
        Math.abs(footY - center.y) / (footY < center.y ? FOREST.north : FOREST.south),
      );
      const name = FOREST.species[Math.floor(random() * FOREST.species.length)] ?? "sapin";
      const footprint = TREE_FOOTPRINT[name];
      if (
        random() > 1.05 - edge * edge ||
        !footprint ||
        !land(x, footY) ||
        touchesPath(edges, x, footY, footprint) ||
        nearStep(x, footY)
      ) {
        continue;
      }
      const species = sourceTrees.indexOf(name);
      if (species < 0) {
        throw new Error(`essence absente du prototype : ${name}`);
      }
      added.push([round(x), round(footY), species, treeScale]);
    }
  }
  return added;
}

function routeNumber(route: string | undefined, nodeId: number): number {
  const match = route?.match(/^Route (\d+)$/);
  if (!match?.[1]) {
    throw new Error(`étape ${nodeId} sans numéro de route (${route})`);
  }
  return Number(match[1]);
}

/** Les étapes que la région numérote elle-même, par id du prototype ; `null` quand le prototype le fait. */
function stepsByNumber(): Map<number, { id: string; route: number }> | null {
  return MAP.stepsOfRoute === undefined
    ? null
    : new Map(
        Object.entries(MAP.stepsOfRoute).flatMap(([route, steps]) =>
          steps.map((step, index) => [
            step,
            { id: `route-${route}-${index + 1}`, route: Number(route) },
          ]),
        ),
      );
}

/** Route d'une entrée, quand un lieu en a plusieurs : elle distingue leurs ids (Grotte Taupiqueur). */
function entranceRoute(detail: string | undefined): number | undefined {
  const match = detail?.match(/Route (\d+)/);
  return match?.[1] ? Number(match[1]) : undefined;
}

async function main(): Promise<void> {
  const source = JSON.parse(readFileSync(SOURCE, "utf8")) as SourceMap;
  const region = source.noeuds.filter(
    (node) => node.region === MAP.name || MAP.sharedPlaces?.has(node.name ?? ""),
  );
  const regionIds = new Set(region.map((node) => node.id));
  const listedSteps = stepsByNumber();
  const kept = region.filter(
    (node) =>
      !MAP.removedPlaces.has(node.name ?? "") &&
      (node.type !== "etape" || listedSteps === null || listedSteps.has(node.id)),
  );
  const keptIds = new Set(kept.map((node) => node.id));

  const ids = new Map<number, string>();
  const stepCount = new Map<number, number>();
  const nodes = kept.map((node) => {
    const base = { x: inFrameX(node.x), y: inFrameY(node.y) };
    const listed = listedSteps?.get(node.id);
    if (listed) {
      const [x, y] = MAP.movedSteps?.[listed.id] ?? [base.x, base.y];
      ids.set(node.id, listed.id);
      const water = node.water === true || MAP.waterSteps?.has(listed.id) === true;
      return { ...listed, kind: "step", x, y, ...(water ? { water } : {}) };
    }
    if (node.type === "etape") {
      const route = routeNumber(node.route, node.id);
      const index = (stepCount.get(route) ?? 0) + 1;
      stepCount.set(route, index);
      const id = `route-${route}-${index}`;
      ids.set(node.id, id);
      return { id, kind: "step", ...base, route, ...(node.water ? { water: true } : {}) };
    }
    const name = MAP.placeKeys[node.name ?? ""];
    if (!name) {
      throw new Error(`lieu sans clé de nom : ${node.name}`);
    }
    const entrance = entranceRoute(node.detail);
    const id = entrance === undefined ? name : `${name}-route-${entrance}`;
    ids.set(node.id, id);
    const moved = MAP.movedPlaces[id];
    if (moved) {
      base.x = moved.x;
      base.y = moved.y;
    }
    if (node.type === "ville") {
      const size = MAP.townSizes[name];
      if (!size) {
        throw new Error(`ville sans taille : ${name}`);
      }
      return { id, kind: "town", ...base, name, size };
    }
    // Les Îles Écume, seul lieu « île » du prototype, sont une grotte qu'on traverse.
    const style = node.style === "island" ? PlaceStyle.Cave : node.style;
    if (style === undefined || !PLACE_STYLES.has(style)) {
      throw new Error(`style de lieu inconnu : ${node.style}`);
    }
    return { id, kind: "place", ...base, name, style };
  });

  for (const { id, at, ...look } of MAP.addedSites ?? []) {
    const kind = "size" in look ? "town" : "place";
    nodes.push({ id, kind, x: at[0], y: at[1], name: id, ...look });
  }
  for (const { id, route, area, at, water: atSea } of MAP.addedSteps ?? []) {
    const water = atSea === true || MAP.waterSteps?.has(id) === true;
    nodes.push({
      id,
      kind: "step",
      x: at[0],
      y: at[1],
      route,
      ...(area === undefined ? {} : { area }),
      ...(water ? { water } : {}),
    });
  }

  const positions = new Map(nodes.map((node) => [node.id, [node.x, node.y] as const]));
  const position = (id: string | undefined): Point => {
    const point = id === undefined ? undefined : positions.get(id);
    if (!point) {
      throw new Error(`nœud introuvable : ${id}`);
    }
    return point;
  };
  const edges = source.aretes
    .filter((edge) => keptIds.has(edge.a) && keptIds.has(edge.b))
    .filter((edge) => listedSteps === null || edge.kind === "route")
    .filter((edge) => !crossingBetween(ids.get(edge.a), ids.get(edge.b)))
    .filter((edge) => !MAP.removedLinks?.has(`${ids.get(edge.a)}>${ids.get(edge.b)}`))
    .map((edge) => {
      if (MAP.movedPlaces[ids.get(edge.a) ?? ""]) {
        throw new Error(
          `lieu déplacé en tête de liaison : ${ids.get(edge.a)}, l'attendre en \`b\``,
        );
      }
      const original = ids.get(edge.b);
      const moved = original === undefined ? undefined : MAP.movedPlaces[original];
      const kind = MAP.surfLinks?.has(`${ids.get(edge.a)}>${original}`)
        ? WorldMapEdgeKind.Surf
        : moved?.from
          ? (moved.kind ?? "access")
          : EDGE_KINDS[edge.kind];
      if (!kind) {
        throw new Error(`type de liaison hors région : ${edge.kind}`);
      }
      const from = moved?.from ?? ids.get(edge.a);
      const to = original;
      if (from === undefined || to === undefined) {
        throw new Error(`liaison vers un nœud inconnu : ${edge.a} → ${edge.b}`);
      }
      // Un lieu déplacé repart d'un tracé droit vers sa nouvelle place, coudé par `elbows` au besoin.
      const traced =
        moved || listedSteps !== null
          ? [position(from), position(to)]
          : edge.points.map(([x, y]) => [inFrameX(x), inFrameY(y)] as const);
      const start = traced[0];
      const end = traced[traced.length - 1];
      if (!start || !end) {
        throw new Error(`liaison sans tracé : ${from} → ${to}`);
      }
      const points = axisAlignedPath(`${from}>${to}`, start, end, traced);
      return {
        from,
        to,
        kind,
        // La mer se franchit en Surf : seule règle qui ferme une liaison dans ce lot.
        unlock: kind === WorldMapEdgeKind.Surf ? WorldMapUnlock.Surf : WorldMapUnlock.Start,
        length: round(pathLength(points)),
        points,
        ...(edge.bridge || MAP.bridges.has(`${from}>${to}`) ? { bridge: true } : {}),
      };
    });

  for (const { from, to, kind } of MAP.addedLinks ?? []) {
    const ends = [position(from), position(to)] as const;
    const points = axisAlignedPath(`${from}>${to}`, ends[0], ends[1], ends);
    edges.push({
      from,
      to,
      kind,
      unlock: kind === WorldMapEdgeKind.Surf ? WorldMapUnlock.Surf : WorldMapUnlock.Start,
      length: round(pathLength(points)),
      points,
      ...bridgeOf(from, to),
      ...landingsOf(from, to),
    });
  }

  const inside = (x: number, y: number): boolean =>
    x >= MAP.frame.x &&
    y >= MAP.frame.y &&
    x < MAP.frame.x + MAP.frame.width &&
    y < MAP.frame.y + MAP.frame.height + 8;
  // Les arbres gardent leur taille d'écran : leur échelle suit celle de la carte.
  const treeScale = (scale: number): number => round(scale * WORLD_MAP_SCALE * 1000) / 1000;
  const land = await readLand();
  const crossed = MAP.crossings.reduce<{ nodes: MapNode[]; edges: MapEdge[] }>(
    (map, crossing) => applyCrossing(crossing, map),
    { nodes, edges },
  );
  const onLand = (x: number, y: number): boolean =>
    land(x / WORLD_MAP_SCALE + MAP.frame.x, y / WORLD_MAP_SCALE + MAP.frame.y);
  checkCrossingsOnLand(onLand);
  const forest = MAP.crossings
    .filter(({ style }) => style === PlaceStyle.Forest)
    .flatMap((crossing) =>
      forestTrees(
        crossing,
        source.sprites_arbres,
        crossed.nodes,
        crossed.edges,
        onLand,
        treeScale(source.arbres[0]?.[3] ?? 1),
      ),
    );
  const trees = [
    ...source.arbres
      .filter(([x, y]) => inside(x, y))
      .filter(
        ([x, y, species]) =>
          !hidesCrossingStep(inFrameX(x), inFrameY(y), source.sprites_arbres[species] ?? ""),
      )
      // Le P10 a déjà écarté les siens des tracés ; un terrain peint avant sa carte ne les connaît pas.
      .filter(
        ([x, y, species]) =>
          MAP.sources === undefined ||
          !(
            crowdsNode(crossed.nodes, inFrameX(x), inFrameY(y)) ||
            touchesPath(
              crossed.edges,
              inFrameX(x),
              inFrameY(y),
              TREE_FOOTPRINT[source.sprites_arbres[species] ?? ""] ?? [18, 41],
            )
          ),
      )
      .map(([x, y, species, scale]): [number, number, number, number] => [
        inFrameX(x),
        inFrameY(y),
        species,
        treeScale(scale),
      ]),
    ...forest,
  ].sort((a, b) => a[1] - b[1]);

  const map = {
    frame: {
      width: MAP.frame.width * WORLD_MAP_SCALE,
      height: MAP.frame.height * WORLD_MAP_SCALE,
    },
    start: MAP.start,
    treeSpecies: source.sprites_arbres.map((species) => {
      const id = TREE_SPECIES[species];
      if (!id) {
        throw new Error(`essence inconnue : ${species}`);
      }
      return id;
    }),
    nodes: crossed.nodes,
    edges: crossed.edges,
    trees,
  };
  const header = [
    "// Généré par scripts/build-world-map.ts, ne pas éditer.",
    'import type { WorldMap } from "@pokemon-tactic/core";',
    "",
    `/** La carte du monde de ${MAP.name}, ${MAP.sources === undefined ? "extraite du prototype P10" : "posée sur son terrain peint"}. */`,
  ].join("\n");
  writeFileSync(
    OUTPUT,
    `${header}\nexport const ${MAP.constant} = ${JSON.stringify(map)} satisfies WorldMap;\n`,
  );
  execFileSync("pnpm", ["exec", "biome", "format", "--write", OUTPUT], { stdio: "ignore" });

  const leaving = source.aretes.filter(
    (edge) => regionIds.has(edge.a) !== regionIds.has(edge.b),
  ).length;
  console.log(
    `${crossed.nodes.length} nœuds, ${crossed.edges.length} liaisons (${leaving} hors région écartées), ${trees.length} arbres dont ${forest.length} ajoutés aux forêts → ${OUTPUT}`,
  );
}

await main();
