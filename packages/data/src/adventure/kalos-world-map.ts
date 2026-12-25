import { lazyWorldMap } from "./lazy-world-map";

/** La carte du monde de Kalos (plan 330). */
export const loadKalosWorldMap = lazyWorldMap(() =>
  import("./kalos-map").then((module) => module.kalosMap),
);
