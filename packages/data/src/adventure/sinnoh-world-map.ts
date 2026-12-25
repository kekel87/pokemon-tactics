import type { WorldMap } from "@pokemon-tactic/core";
import { deepFreeze } from "../deep-freeze";

let sinnohWorldMap: Promise<WorldMap> | null = null;

/** La carte du monde de Sinnoh (plan 328), chargée à la demande comme les autres. */
export function loadSinnohWorldMap(): Promise<WorldMap> {
  sinnohWorldMap ??= import("./sinnoh-map").then((module) => deepFreeze(module.sinnohMap));
  return sinnohWorldMap;
}
