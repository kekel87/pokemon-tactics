/**
 * Extrait la carte du monde de Kanto du prototype P10 (plan 253) : graphe, arbres, cadre.
 *
 * Source (hors git) : `assets-src/references/aventure/poc-carte/iterations/p10-kanto/japon.json`, produit par
 * `assets-src/poc-carte/iterations/p10-kanto/outils/kanto_p10.py`. Sortie commitée : le module TypeScript
 * `packages/data/src/adventure/kanto-map.ts`, coordonnées ramenées au cadre et agrandies ×`WORLD_MAP_SCALE`
 * (pixels de carte), chaque tracé coudé à angle droit (`ELBOWS`). La Forêt de Jade reçoit des arbres de plus,
 * tirés ici sur la terre et hors des tracés.
 *
 * Usage : pnpm build-world-map
 */
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import sharp from "sharp";
import { PlaceStyle } from "../packages/core/src/adventure/place-style.js";
import { createPrng } from "../packages/core/src/utils/prng.js";
import { KANTO_FRAME, P10_DIR, WORLD_MAP_SCALE } from "./world-map-frame.js";

const ROOT = resolve(import.meta.dirname, "..");
const SOURCE = resolve(ROOT, P10_DIR, "japon.json");
const OUTPUT = resolve(ROOT, "packages/data/src/adventure/kanto-map.ts");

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
}

interface SourceMap {
  sprites_arbres: string[];
  arbres: [number, number, number, number][];
  noeuds: SourceNode[];
  aretes: SourceEdge[];
}

/** Lieux de Kanto : nom du prototype → clé de nom (`locations.*.json`). */
const PLACE_KEYS: Record<string, string> = {
  "Bourg Palette": "pallet-town",
  Jadielle: "viridian-city",
  Argenta: "pewter-city",
  Azuria: "cerulean-city",
  Lavanville: "lavender-town",
  "Carmin sur Mer": "vermilion-city",
  Céladopole: "celadon-city",
  Parmanie: "fuchsia-city",
  Safrania: "saffron-city",
  "Cramois'Île": "cinnabar-island",
  "Plateau Indigo": "indigo-plateau",
  "Forêt de Jade": "viridian-forest",
  "Mont Sélénite": "mt-moon",
  "Grotte Sombre": "rock-tunnel",
  "Route Victoire": "victory-road",
  "Îles Écume": "seafoam-islands",
  "Grotte Taupiqueur": "digletts-cave",
  "Caverne Azurée": "cerulean-cave",
  Centrale: "power-plant",
  "Tour Pokémon": "pokemon-tower",
  "Parc Safari": "safari-zone",
  "Manoir Pokémon": "pokemon-mansion",
};

/** Taille de l'icône d'une ville : bourg, ville, grande ville, métropole. */
const TOWN_SIZES: Record<string, string> = {
  "pallet-town": "village",
  "lavender-town": "village",
  "cinnabar-island": "village",
  "indigo-plateau": "village",
  "viridian-city": "town",
  "pewter-city": "town",
  "fuchsia-city": "town",
  "cerulean-city": "city",
  "vermilion-city": "city",
  "celadon-city": "metropolis",
  "saffron-city": "metropolis",
};

const TREE_SPECIES: Record<string, string> = {
  "sapin-enneige": "snowy-pine",
  sapin: "pine",
  feuillu: "broadleaf",
  "feuillu-rond": "round-broadleaf",
  palmier: "palm",
};

const EDGE_KINDS: Record<string, string> = {
  route: "road",
  acces: "access",
  surf: "surf",
  eau: "surf",
  tunnel: "tunnel",
};

const PLACE_STYLES: ReadonlySet<string> = new Set(Object.values(PlaceStyle));

const round = (value: number): number => Math.round(value * 10) / 10;
const inFrameX = (x: number): number => round((x - KANTO_FRAME.x) * WORLD_MAP_SCALE);
const inFrameY = (y: number): number => round((y - KANTO_FRAME.y) * WORLD_MAP_SCALE);

/** L'opacité du calque de terre P10 : la terre est là où il est opaque. */
async function readLand(): Promise<(x: number, y: number) => boolean> {
  const { data, info } = await sharp(resolve(ROOT, P10_DIR, "layers", "02-terre.png"))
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

/**
 * Coudes des tracés qui ne sont pas alignés sur les axes : la carte n'a que des segments horizontaux ou
 * verticaux (retour de recette du 2026-12-01). Clé `from>to` ; chaque coin vaut une coordonnée ou celle d'une
 * extrémité (`"from"`, `"to"`). Un accès part le long de sa route (caché sous elle) puis tourne vers le lieu ;
 * le Surf vers un lieu part par le côté libre de la ville.
 */
type Coordinate = number | "from" | "to";
const ELBOWS: Readonly<Record<string, readonly (readonly [Coordinate, Coordinate])[]>> = {
  "route-2-2>digletts-cave-route-2": [["from", "to"]],
  "route-10-1>power-plant": [["to", "from"]],
  "lavender-town>pokemon-tower": [["to", "from"]],
  "fuchsia-city>safari-zone": [["from", "to"]],
  "cinnabar-island>pokemon-mansion": [["to", "from"]],
  // La Grotte Taupiqueur part à l'est de la Route 2, descend entre les Routes 2 et 17, passe la Route 17 entre
  // deux étapes et file sous la baie, puis rejoint par le sud l'entrée de la Route 11, à l'est de Carmin sur Mer,
  // en passant sous le nom de la ville plutôt qu'à travers.
  "digletts-cave-route-2>digletts-cave-route-11": [
    [909, "from"],
    [909, 944.5],
    [1250, 944.5],
    [1250, 1100],
    ["to", 1100],
  ],
};

type Point = readonly [number, number];

/** Lieux du prototype retirés de la carte : les Souterrains, sans Pokémon (recette du 2026-12-01). */
const REMOVED_PLACES: ReadonlySet<string> = new Set(["Souterrain"]);

/**
 * Lieux déplacés en recette (2026-12-01), en pixels de carte. `from` relie le lieu à une autre étape que celle
 * du prototype, par un accès à pied sauf `kind` : la Caverne Azurée est au nord de la Route 4, à l'ouest
 * d'Azuria, derrière le lac que `scripts/world-map-relief.ts` creuse devant son entrée, d'où le Surf. La Tour
 * Pokémon se colle à Lavanville comme le Manoir Pokémon à Cramois'Île.
 */
const MOVED_PLACES: Readonly<
  Record<string, { x: number; y: number; from?: string; kind?: "surf" }>
> = {
  "cerulean-cave": { x: 1318.8, y: 626, from: "route-4-5", kind: "surf" },
  "pokemon-tower": { x: 1621.8, y: 838 },
};

/** Liaisons dessinées en pont, en plus de celles du prototype : la montée d'Azuria à la Route 24. */
const BRIDGES: ReadonlySet<string> = new Set(["cerulean-city>route-24-1"]);

/** Le tracé d'une liaison en pixels de carte, coudes compris ; refuse tout segment oblique. */
function axisAlignedPath(key: string, from: Point, to: Point, source: readonly Point[]): Point[] {
  const elbows = ELBOWS[key];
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

const pathLength = (points: readonly Point[]): number =>
  points.reduce((sum, point, index) => {
    const previous = points[index - 1];
    return previous ? sum + Math.hypot(point[0] - previous[0], point[1] - previous[1]) : sum;
  }, 0);

/**
 * Arbres ajoutés à la Forêt de Jade (pixels de carte) : serrés le long de la Route 2 qui la traverse, plus
 * clairsemés en s'éloignant, jusque sous l'icône de la forêt (dessinée par-dessus), jamais sur un tracé.
 */
const FOREST = {
  name: "viridian-forest",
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

interface BuiltNode {
  readonly id: string;
  readonly kind: string;
  readonly x: number;
  readonly y: number;
}

interface BuiltEdge {
  readonly points: readonly Point[];
}

/** Des arbres de plus dans la Forêt de Jade, sur la terre, hors des tracés et des étapes (pixels de carte). */
function forestTrees(
  sourceTrees: readonly string[],
  nodes: readonly BuiltNode[],
  edges: readonly BuiltEdge[],
  land: (x: number, y: number) => boolean,
  treeScale: number,
): [number, number, number, number][] {
  const center = nodes.find((node) => node.id === FOREST.name);
  if (!center) {
    throw new Error(`nœud introuvable : ${FOREST.name}`);
  }
  // Un arbre ne touche aucun tracé : sa boîte, élargie de l'écart, ne coupe aucun segment.
  const onPath = (x: number, y: number, [half, height]: readonly [number, number]): boolean =>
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
        onPath(x, footY, footprint) ||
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

/** Route d'une entrée, quand un lieu en a plusieurs : elle distingue leurs ids (Grotte Taupiqueur). */
function entranceRoute(detail: string | undefined): number | undefined {
  const match = detail?.match(/Route (\d+)/);
  return match?.[1] ? Number(match[1]) : undefined;
}

async function main(): Promise<void> {
  const source = JSON.parse(readFileSync(SOURCE, "utf8")) as SourceMap;
  const region = source.noeuds.filter((node) => node.region === "Kanto");
  const regionIds = new Set(region.map((node) => node.id));
  const kanto = region.filter((node) => !REMOVED_PLACES.has(node.name ?? ""));
  const kantoIds = new Set(kanto.map((node) => node.id));

  const ids = new Map<number, string>();
  const stepCount = new Map<number, number>();
  const nodes = kanto.map((node) => {
    const base = { x: inFrameX(node.x), y: inFrameY(node.y) };
    if (node.type === "etape") {
      const route = routeNumber(node.route, node.id);
      const index = (stepCount.get(route) ?? 0) + 1;
      stepCount.set(route, index);
      const id = `route-${route}-${index}`;
      ids.set(node.id, id);
      return { id, kind: "step", ...base, route, ...(node.water ? { water: true } : {}) };
    }
    const name = PLACE_KEYS[node.name ?? ""];
    if (!name) {
      throw new Error(`lieu sans clé de nom : ${node.name}`);
    }
    const entrance = entranceRoute(node.detail);
    const id = entrance === undefined ? name : `${name}-route-${entrance}`;
    ids.set(node.id, id);
    const moved = MOVED_PLACES[id];
    if (moved) {
      base.x = moved.x;
      base.y = moved.y;
    }
    if (node.type === "ville") {
      const size = TOWN_SIZES[name];
      if (!size) {
        throw new Error(`ville sans taille : ${name}`);
      }
      return { id, kind: "town", ...base, name, size };
    }
    const style = node.style;
    if (style === undefined || !PLACE_STYLES.has(style)) {
      throw new Error(`style de lieu inconnu : ${node.style}`);
    }
    return { id, kind: "place", ...base, name, style };
  });

  const positions = new Map(nodes.map((node) => [node.id, [node.x, node.y] as const]));
  const position = (id: string | undefined): Point => {
    const point = id === undefined ? undefined : positions.get(id);
    if (!point) {
      throw new Error(`nœud introuvable : ${id}`);
    }
    return point;
  };
  const edges = source.aretes
    .filter((edge) => kantoIds.has(edge.a) && kantoIds.has(edge.b))
    .map((edge) => {
      if (MOVED_PLACES[ids.get(edge.a) ?? ""]) {
        throw new Error(
          `lieu déplacé en tête de liaison : ${ids.get(edge.a)}, l'attendre en \`b\``,
        );
      }
      const original = ids.get(edge.b);
      const moved = original === undefined ? undefined : MOVED_PLACES[original];
      const kind = moved?.from ? (moved.kind ?? "access") : EDGE_KINDS[edge.kind];
      if (!kind) {
        throw new Error(`type de liaison hors Kanto : ${edge.kind}`);
      }
      const from = moved?.from ?? ids.get(edge.a);
      const to = original;
      // Un lieu déplacé repart d'un tracé droit vers sa nouvelle place, coudé par `ELBOWS` au besoin.
      const traced = moved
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
        unlock: kind === "surf" ? "surf" : "start",
        length: round(pathLength(points)),
        points,
        ...(edge.bridge || BRIDGES.has(`${from}>${to}`) ? { bridge: true } : {}),
      };
    });

  const inside = (x: number, y: number): boolean =>
    x >= KANTO_FRAME.x &&
    y >= KANTO_FRAME.y &&
    x < KANTO_FRAME.x + KANTO_FRAME.width &&
    y < KANTO_FRAME.y + KANTO_FRAME.height + 8;
  // Les arbres gardent leur taille d'écran : leur échelle suit celle de la carte.
  const treeScale = (scale: number): number => round(scale * WORLD_MAP_SCALE * 1000) / 1000;
  const land = await readLand();
  const forest = forestTrees(
    source.sprites_arbres,
    nodes,
    edges,
    (x, y) => land(x / WORLD_MAP_SCALE + KANTO_FRAME.x, y / WORLD_MAP_SCALE + KANTO_FRAME.y),
    treeScale(source.arbres[0]?.[3] ?? 1),
  );
  const trees = [
    ...source.arbres
      .filter(([x, y]) => inside(x, y))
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
      width: KANTO_FRAME.width * WORLD_MAP_SCALE,
      height: KANTO_FRAME.height * WORLD_MAP_SCALE,
    },
    start: "pallet-town",
    treeSpecies: source.sprites_arbres.map((species) => {
      const id = TREE_SPECIES[species];
      if (!id) {
        throw new Error(`essence inconnue : ${species}`);
      }
      return id;
    }),
    nodes,
    edges,
    trees,
  };
  const header = [
    "// Généré par scripts/build-world-map.ts, ne pas éditer.",
    'import type { WorldMap } from "@pokemon-tactic/core";',
    "",
    "/** La carte du monde de Kanto (plan 253), extraite du prototype P10. */",
  ].join("\n");
  writeFileSync(
    OUTPUT,
    `${header}\nexport const kantoMap = ${JSON.stringify(map)} satisfies WorldMap;\n`,
  );
  execFileSync("pnpm", ["exec", "biome", "format", "--write", OUTPUT], { stdio: "ignore" });

  const crossing = source.aretes.filter(
    (edge) => regionIds.has(edge.a) !== regionIds.has(edge.b),
  ).length;
  console.log(
    `${nodes.length} nœuds, ${edges.length} liaisons (${crossing} hors Kanto écartées), ${trees.length} arbres dont ${forest.length} ajoutés à la Forêt de Jade → ${OUTPUT}`,
  );
}

await main();
