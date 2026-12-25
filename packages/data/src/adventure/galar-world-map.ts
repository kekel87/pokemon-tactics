import { lazyWorldMap } from "./lazy-world-map";

/** La carte du monde de Galar (plan 332). */
export const loadGalarWorldMap = lazyWorldMap(() =>
  import("./galar-map").then((module) => module.galarMap),
);
