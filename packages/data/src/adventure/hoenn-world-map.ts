import { lazyWorldMap } from "./lazy-world-map";

/** La carte du monde de Hoenn (plan 326). */
export const loadHoennWorldMap = lazyWorldMap(() =>
  import("./hoenn-map").then((module) => module.hoennMap),
);
