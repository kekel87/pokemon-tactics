/**
 * Peint le terrain d'Alola (plan 331) : les quatre îles de l'esquisse, chacune avec l'altitude de l'île de Hawaï qui
 * l'inspire, et le Paradis Æther.
 *
 * Usage : pnpm build-alola-terrain --out <dossier>   (les tuiles y restent en cache)
 */
import { buildSketchTerrain } from "./sketch-terrain.js";
import { ALOLA_FRAME, ALOLA_SKETCH } from "./world-map-frame.js";

await buildSketchTerrain({ region: "alola", frame: ALOLA_FRAME, sketch: ALOLA_SKETCH, seed: 331 });
