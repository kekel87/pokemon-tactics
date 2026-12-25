import { lazyWorldMap } from "./lazy-world-map";

/** La carte du monde de Johto (plan 322). */
export const loadJohtoWorldMap = lazyWorldMap(() =>
  import("./johto-map").then((module) => module.johtoMap),
);
