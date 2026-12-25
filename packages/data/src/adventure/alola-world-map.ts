import { lazyWorldMap } from "./lazy-world-map";

/** La carte du monde d'Alola (plan 331). */
export const loadAlolaWorldMap = lazyWorldMap(() =>
  import("./alola-map").then((module) => module.alolaMap),
);
