import { lazyWorldMap } from "./lazy-world-map";

/** La carte du monde de Kanto (plan 253). */
export const loadKantoWorldMap = lazyWorldMap(() =>
  import("./kanto-map").then((module) => module.kantoMap),
);
