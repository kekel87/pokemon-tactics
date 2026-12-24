import type { WorldMap } from "@pokemon-tactic/core";
import { deepFreeze } from "../deep-freeze";

let johtoWorldMap: Promise<WorldMap> | null = null;

/** La carte du monde de Johto (plan 322), chargée à la demande comme celle de Kanto. */
export function loadJohtoWorldMap(): Promise<WorldMap> {
  johtoWorldMap ??= import("./johto-map").then((module) => deepFreeze(module.johtoMap));
  return johtoWorldMap;
}
