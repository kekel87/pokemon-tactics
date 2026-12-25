import type { WorldMap } from "@pokemon-tactic/core";
import { deepFreeze } from "../deep-freeze";

let hoennWorldMap: Promise<WorldMap> | null = null;

/** La carte du monde de Hoenn (plan 326), chargée à la demande comme les autres. */
export function loadHoennWorldMap(): Promise<WorldMap> {
  hoennWorldMap ??= import("./hoenn-map").then((module) => deepFreeze(module.hoennMap));
  return hoennWorldMap;
}
