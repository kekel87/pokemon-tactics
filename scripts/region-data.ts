/**
 * Ce que partagent les scripts qui écrivent les données d'une région depuis une décompilation (plans 322 et 326) :
 * espèces, tirages des sauvages, répartition des dresseurs sur le chemin, écriture des modules.
 */
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import type { WorldMap } from "../packages/core/src/index.js";
import type { WildEncounterSlot } from "../packages/data/src/adventure/wild-encounter.js";

const ROOT = resolve(import.meta.dirname, "..");
const OUTPUT = resolve(ROOT, "packages/data/src/adventure");
/** En dessous, l'espèce n'est qu'un créneau rare d'une seule version à une seule heure. */
const MIN_WEIGHT = 1;

const referenceIds = new Set(
  (
    JSON.parse(readFileSync(resolve(ROOT, "packages/data/reference/pokemon.json"), "utf8")) as {
      id: string;
    }[]
  ).map((entry) => entry.id),
);

/** Les noms que les décompilations écrivent autrement. */
const SPECIES_IDS: Readonly<Record<string, string>> = { SPECIES_FARFETCHD: "farfetch-d" };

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

/** Les étapes qui se partagent les dresseurs d'un plan, dans l'ordre du chemin. */
export interface Placement {
  readonly nodes: readonly string[];
  readonly site?: string;
}

/** Les étapes d'une route, dans l'ordre du chemin, ou `undefined` si la carte ne l'a pas. */
export function routePlacement(map: WorldMap, route: number): Placement | undefined {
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

/**
 * Les dresseurs postés d'un plan, dans l'ordre où le chemin les croise, répartis entre ses étapes. `turned` : la
 * carte a tourné la région d'un quart de tour, l'est du jeu y est en bas et son nord à droite.
 */
export function placeAlongPath(
  map: WorldMap,
  posted: readonly PostedTrainer[],
  { nodes }: Placement,
  turned = false,
): { readonly constant: string; readonly node: string }[] {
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
  const ordered = [...standing].sort(([, left], [, right]) => left - right);
  return ordered.map(([constant], index) => ({
    constant,
    node: nodes[Math.floor((index * nodes.length) / ordered.length)] ?? "",
  }));
}

export function writeModule(file: string, content: string): void {
  const path = resolve(OUTPUT, file);
  writeFileSync(path, content);
  execFileSync("pnpm", ["exec", "biome", "check", "--write", path], {
    cwd: ROOT,
    stdio: "inherit",
  });
}
