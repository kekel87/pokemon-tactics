/**
 * Peint le terrain de Galar (plan 332) : la Grande-Bretagne retournée, Winscor sur Londres, le départ au sud comme dans
 * le jeu. L'altitude réelle manque de neige : les monts de la Route 10 sont ajoutés à leur place du jeu.
 *
 * Usage : pnpm build-galar-terrain --out <dossier>   (les tuiles y restent en cache)
 */
import { buildSketchTerrain } from "./sketch-terrain.js";
import { GALAR_FRAME, GALAR_SKETCH } from "./world-map-frame.js";

await buildSketchTerrain({ region: "galar", frame: GALAR_FRAME, sketch: GALAR_SKETCH, seed: 332 });
