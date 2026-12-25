import { lazyWorldMap } from "./lazy-world-map";

/** La carte du monde de Sinnoh (plan 328). */
export const loadSinnohWorldMap = lazyWorldMap(() =>
  import("./sinnoh-map").then((module) => module.sinnohMap),
);
