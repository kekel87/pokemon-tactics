/**
 * Ce que partagent les scripts qui écrivent les données d'une région depuis une décompilation (plans 322 et 326) :
 * espèces, tirages des sauvages, répartition des dresseurs sur le chemin, écriture des modules.
 */
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import type { WorldMap } from "../packages/core/src/index.js";
import type { AdventureTrainer } from "../packages/data/src/adventure/adventure-trainer.js";
import type { WildEncounterSlot } from "../packages/data/src/adventure/wild-encounter.js";

const ROOT = resolve(import.meta.dirname, "..");
const OUTPUT = resolve(ROOT, "packages/data/src/adventure");
/** En dessous, l'espèce n'est qu'un créneau rare d'une seule version à une seule heure. */
const MIN_WEIGHT = 1;

/** Le clone de la décompilation, ou le relevé des wikis, donné par `--sources`. */
export function openSources(region: string): {
  readonly path: (path: string) => string;
  readonly read: (path: string) => string;
  readonly readJson: <Content>(path: string) => Content;
} {
  const { sources } = parseArgs({ options: { sources: { type: "string" } } }).values;
  if (sources === undefined) {
    throw new Error(`Usage : pnpm build-${region}-data --sources <dossier des sources>`);
  }
  const path = (inside: string): string => resolve(sources, inside);
  const read = (inside: string): string => readFileSync(path(inside), "utf8");
  return { path, read, readJson: <Content>(inside: string) => JSON.parse(read(inside)) as Content };
}

const referenceIds = new Set(
  (
    JSON.parse(readFileSync(resolve(ROOT, "packages/data/reference/pokemon.json"), "utf8")) as {
      id: string;
    }[]
  ).map((entry) => entry.id),
);

/** Les noms que les décompilations et les wikis écrivent autrement. */
const SPECIES_IDS: Readonly<Record<string, string>> = {
  SPECIES_FARFETCHD: "farfetch-d",
  SPECIES_FLABEBE: "flabe-be",
  SPECIES_SIRFETCHD: "sirfetch-d",
  "SPECIES_NIDORAN♀": "nidoran-f",
  "SPECIES_NIDORAN♂": "nidoran-m",
};

export function speciesId(constant: string): string {
  const id =
    SPECIES_IDS[constant] ??
    constant
      .replace(/^SPECIES_/, "")
      .toLowerCase()
      .replaceAll("_", "-");
  if (!referenceIds.has(id)) {
    throw new Error(`espèce inconnue : ${constant}`);
  }
  return id;
}

export interface Draw {
  readonly species: string;
  readonly min: number;
  readonly max: number;
  readonly weight: number;
}

/** Les tirages réunis par espèce, en % du total. */
export function mergeDraws(draws: readonly Draw[]): WildEncounterSlot[] {
  const total = draws.reduce((sum, draw) => sum + draw.weight, 0);
  const bySpecies = Map.groupBy(draws, (draw) => draw.species);
  return [...bySpecies]
    .map(([species, own]) => ({
      species,
      minLevel: Math.min(...own.map((draw) => draw.min)),
      maxLevel: Math.max(...own.map((draw) => draw.max)),
      weight: Math.round((own.reduce((sum, draw) => sum + draw.weight, 0) / total) * 100),
    }))
    .filter((slot) => slot.weight >= MIN_WEIGHT)
    .sort((first, second) => second.weight - first.weight);
}

/** La part de chaque créneau, en % (moteur de la quatrième génération). */
export const GEN4_GRASS_WEIGHTS = [20, 20, 10, 10, 10, 10, 5, 5, 4, 4, 1, 1];
export const GEN4_SURF_WEIGHTS = [60, 30, 5, 4, 1];

export type Medium = "grass" | "surf";
/** Le milieu, puis les plans du jeu dont une étape réunit les rencontres ; sans plan, aucune. */
export type EncounterSource = readonly [Medium, ...string[]];

/** Les rencontres de chaque étape : celles de `known`, sinon celles de sa route (`routeMap` donne son plan). */
export function buildEncounters(
  map: WorldMap,
  known: Readonly<Record<string, EncounterSource>>,
  routeMap: (route: number) => string,
  drawsOf: (map: string, medium: Medium) => readonly Draw[],
): Record<string, WildEncounterSlot[]> {
  const result: Record<string, WildEncounterSlot[]> = {};
  for (const node of map.nodes) {
    const route = "route" in node && !("name" in node) ? node.route : undefined;
    const ownRoute = route === undefined ? [] : [routeMap(route)];
    const [medium, ...maps] = known[node.id] ?? ["water" in node ? "surf" : "grass", ...ownRoute];
    if (maps.length === 0) {
      continue;
    }
    const draws = maps.flatMap((name) => drawsOf(name, medium));
    if (draws.length === 0) {
      throw new Error(`aucune rencontre pour ${node.id}`);
    }
    result[node.id] = mergeDraws(draws);
  }
  return result;
}

/** Les étapes qui se partagent les dresseurs d'un plan, dans l'ordre du chemin. */
export interface Placement {
  readonly nodes: readonly string[];
  readonly site?: string;
}

export const site = (node: string, id: string): Placement => ({ nodes: [node], site: id });

/** Où vont les dresseurs du plan `name` : sa place dans `places`, sinon les étapes de sa route (`routeName`). */
export function placementOf(
  map: WorldMap,
  places: Readonly<Record<string, Placement>>,
  routeName: RegExp,
  name: string,
): Placement | undefined {
  return places[name] ?? routePlacement(map, Number(routeName.exec(name)?.[1]));
}

/** Les étapes d'une route, dans l'ordre du chemin, ou `undefined` si la carte ne l'a pas. */
function routePlacement(map: WorldMap, route: number): Placement | undefined {
  const nodes = map.nodes
    .filter((node) => !("name" in node) && "route" in node && node.route === route)
    .map((node) => node.id);
  return nodes.length === 0 ? undefined : { nodes };
}

/** Un dresseur posté sur un plan du jeu : `x` vers l'est, `y` vers le sud. */
export interface PostedTrainer {
  readonly constant: string;
  readonly x: number;
  readonly y: number;
}

/** Un dresseur et l'étape où il attend. */
export interface PlacedTrainer {
  readonly constant: string;
  readonly node: string;
  readonly site?: string;
}

/**
 * Les dresseurs postés d'un plan, dans l'ordre où le chemin les croise, répartis entre ses étapes. `turned` : la
 * carte a tourné la région d'un quart de tour, l'est du jeu y est en bas et son nord à droite.
 */
export function placeAlongPath(
  map: WorldMap,
  posted: readonly PostedTrainer[],
  { nodes, site: siteId }: Placement,
  turned = false,
): PlacedTrainer[] {
  const positions = nodes.map((id) => {
    const node = map.nodes.find((entry) => entry.id === id);
    if (!node) {
      throw new Error(`lieu absent de la carte : ${id}`);
    }
    return node;
  });
  const first = positions[0];
  const last = positions.at(-1);
  const mapX = (last?.x ?? 0) - (first?.x ?? 0);
  const mapY = (last?.y ?? 0) - (first?.y ?? 0);
  const [dx, dy] = turned ? [mapY, -mapX] : [mapX, mapY];
  const alongPath = ({ x, y }: PostedTrainer): number =>
    Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) * x : Math.sign(dy) * y;
  const standing = new Map<string, number>();
  for (const trainer of posted) {
    // Des jumelles sont deux personnes pour un seul combat.
    if (!standing.has(trainer.constant)) {
      standing.set(trainer.constant, alongPath(trainer));
    }
  }
  return shareOut(
    [...standing].sort(([, left], [, right]) => left - right).map(([constant]) => constant),
    { nodes, ...(siteId === undefined ? {} : { site: siteId }) },
  );
}

/** Des dresseurs déjà dans l'ordre du chemin, répartis entre les étapes de leur place. */
export function shareOut(
  ordered: readonly string[],
  { nodes, site: siteId }: Placement,
): PlacedTrainer[] {
  return ordered.map((constant, index) => ({
    constant,
    node: nodes[Math.floor((index * nodes.length) / ordered.length)] ?? "",
    ...(siteId === undefined ? {} : { site: siteId }),
  }));
}

/** Les dresseurs des routes, puis ceux des lieux dans l'ordre de `places`. */
export function inPlaceOrder(
  placed: ReadonlyMap<string, readonly AdventureTrainer[]>,
  places: Readonly<Record<string, Placement>>,
): { readonly onRoutes: AdventureTrainer[]; readonly inPlaces: AdventureTrainer[] } {
  return {
    onRoutes: [...placed].filter(([map]) => !(map in places)).flatMap(([, trainers]) => trainers),
    inPlaces: Object.keys(places).flatMap((map) => placed.get(map) ?? []),
  };
}

function writeModule(file: string, content: string): void {
  const path = resolve(OUTPUT, file);
  writeFileSync(path, content);
  execFileSync("pnpm", ["exec", "biome", "check", "--write", path], {
    cwd: ROOT,
    stdio: "inherit",
  });
}

/** Le module des sauvages : une liste commune à plusieurs étapes n'y est écrite qu'une fois, au nom de la première. */
export function encountersModule(
  region: string,
  encounters: Readonly<Record<string, readonly WildEncounterSlot[]>>,
): string {
  const places = new Map<string, string[]>();
  for (const [place, slots] of Object.entries(encounters)) {
    const list = JSON.stringify(slots);
    places.set(list, [...(places.get(list) ?? []), place]);
  }
  const nameOf = (place = ""): string => place.toUpperCase().replaceAll("-", "_");
  const shared = [...places].filter(([, { length }]) => length > 1);
  const names = new Map(shared.map(([list, [first]]) => [list, nameOf(first)]));
  const lines = Object.entries(encounters).map(([place, slots]) => {
    const list = JSON.stringify(slots);
    return `${JSON.stringify(place)}: ${names.get(list) ?? list},\n`;
  });
  return `import type { WildEncounterSlot } from "./wild-encounter";

${[...names].map(([list, name]) => `const ${name}: readonly WildEncounterSlot[] = ${list};\n\n`).join("")}export const ${region.toUpperCase()}_ENCOUNTERS: Readonly<Record<string, readonly WildEncounterSlot[]>> = {
${lines.join("")}};
`;
}

/** Écrit les deux modules d'une région, puis le bilan : ce qui est pris, et les plans laissés avec leur raison. */
export function writeRegion({
  region,
  encounters,
  encounterNotes,
  trainers,
  trainerNotes,
  nameSource = "la décompilation",
  leftOut,
  leftOutReasons,
}: {
  readonly region: string;
  readonly encounters: Readonly<Record<string, readonly WildEncounterSlot[]>>;
  /** Les lignes d'en-tête du module : la source, puis ce que les nombres veulent dire. */
  readonly encounterNotes: readonly string[];
  readonly trainers: readonly AdventureTrainer[];
  readonly trainerNotes: readonly string[];
  readonly nameSource?: string;
  /** Plan laissé → ses dresseurs. */
  readonly leftOut: ReadonlyMap<string, number>;
  readonly leftOutReasons: Readonly<Record<string, string>>;
}): void {
  const id = region.toLowerCase();
  const header = (notes: readonly string[]): string =>
    [`Généré par scripts/build-${id}-data.ts, ne pas éditer.`, ...notes]
      .map((line) => `// ${line}\n`)
      .join("");
  writeModule(
    `${id}-encounters.ts`,
    `${header(encounterNotes)}\n${encountersModule(region, encounters)}`,
  );
  writeModule(
    `${id}-trainers.ts`,
    `${header([...trainerNotes, `Les prénoms des dresseurs de route sont ceux de ${nameSource} (EN), comme à Kanto.`])}
import type { AdventureTrainer } from "./adventure-trainer";

export const ${region.toUpperCase()}_TRAINERS: readonly AdventureTrainer[] = ${JSON.stringify(trainers)};
`,
  );
  process.stdout.write(
    `${Object.keys(encounters).length} étapes avec des sauvages, ${trainers.length} dresseurs.\n`,
  );
  for (const [map, count] of leftOut) {
    process.stdout.write(`Écarté : ${map}, ${count} dresseurs (${leftOutReasons[map]})\n`);
  }
}
