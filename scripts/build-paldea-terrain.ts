/**
 * Peint le terrain de Paldea (plan 333) : la péninsule Ibérique. Le grand cratère central et les neiges du Mont Nappé,
 * que le pays réel n'a pas, sont ajoutés à leur place du jeu.
 *
 * Usage : pnpm build-paldea-terrain --out <dossier>   (les tuiles y restent en cache)
 */
import { buildSketchTerrain } from "./sketch-terrain.js";
import { PALDEA_FRAME, PALDEA_SKETCH } from "./world-map-frame.js";

await buildSketchTerrain({
  region: "paldea",
  frame: PALDEA_FRAME,
  sketch: PALDEA_SKETCH,
  seed: 333,
});
