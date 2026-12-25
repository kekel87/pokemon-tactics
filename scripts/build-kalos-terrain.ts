/**
 * Peint le terrain de Kalos (plan 330) : la carte du jeu posée sur la France, Illumis sur Paris. Le Bassin parisien n'a
 * ni terre aride ni montagne : la Route 13 et la montagne de la Route Victoire sont ajoutées à leur place du jeu.
 *
 * Usage : pnpm build-kalos-terrain --out <dossier>   (les tuiles y restent en cache)
 */
import { buildSketchTerrain } from "./sketch-terrain.js";
import { KALOS_FRAME, KALOS_SKETCH } from "./world-map-frame.js";

await buildSketchTerrain({ region: "kalos", frame: KALOS_FRAME, sketch: KALOS_SKETCH, seed: 330 });
