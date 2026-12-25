import type { WorldMap } from "@pokemon-tactic/core";
import { deepFreeze } from "../deep-freeze";

/**
 * La carte du monde d'une région, chargée au premier appel et gardée : le module généré par
 * `scripts/build-world-map.ts` n'entre pas dans le démarrage du jeu.
 */
export function lazyWorldMap(load: () => Promise<WorldMap>): () => Promise<WorldMap> {
  let loaded: Promise<WorldMap> | null = null;
  return () => {
    loaded ??= load().then(deepFreeze);
    return loaded;
  };
}
