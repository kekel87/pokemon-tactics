import { lazyWorldMap } from "./lazy-world-map";

/** La carte du monde de Paldea (plan 333). */
export const loadPaldeaWorldMap = lazyWorldMap(() =>
  import("./paldea-map").then((module) => module.paldeaMap),
);
