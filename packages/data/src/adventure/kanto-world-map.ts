import type { WorldMap } from "@pokemon-tactic/core";
import { deepFreeze } from "../deep-freeze";

let kantoWorldMap: Promise<WorldMap> | null = null;

/**
 * La carte du monde de Kanto (plan 253), chargée à la demande : le module généré par
 * `scripts/build-world-map.ts` n'entre pas dans le démarrage du jeu.
 */
export function loadKantoWorldMap(): Promise<WorldMap> {
  kantoWorldMap ??= import("./kanto-map").then((module) => deepFreeze(module.kantoMap));
  return kantoWorldMap;
}
