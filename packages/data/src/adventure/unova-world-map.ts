import { lazyWorldMap } from "./lazy-world-map";

/** La carte du monde d'Unys (plan 329). */
export const loadUnovaWorldMap = lazyWorldMap(() =>
  import("./unova-map").then((module) => module.unovaMap),
);
