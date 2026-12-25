/**
 * Peint le terrain d'Unys (plan 329) : la carte du jeu posée sur New York, Volucité sur Manhattan. New York n'a ni
 * désert ni montagne au nord de Janusia : le Désert Délassant et la montagne de la Route Victoire sont ajoutés.
 *
 * Usage : pnpm build-unova-terrain --out <dossier>   (les tuiles y restent en cache)
 */
import { buildSketchTerrain } from "./sketch-terrain.js";
import { UNOVA_FRAME, UNOVA_SKETCH } from "./world-map-frame.js";

await buildSketchTerrain({ region: "unova", frame: UNOVA_FRAME, sketch: UNOVA_SKETCH, seed: 329 });
