import type { TerrainSketch } from "./sketch-terrain.js";

/**
 * Cadre de la carte dans la zone Japon du prototype P10 (pixels de zone) : Kanto, la mer et la terre qui
 * l'entourent, assez large pour que la caméra n'en montre jamais le bord jusqu'à 2560 × 1440 (plan 253).
 */
export const KANTO_FRAME = { x: 1150, y: 1400, width: 1300, height: 960 } as const;

/** Le cadre de Johto (plan 322), avec les mêmes marges que Kanto autour des villes et de la Ligue. */
export const JOHTO_FRAME = { x: 550, y: 1450, width: 1320, height: 1000 } as const;

/** Le cadre de Hoenn (plan 326) : il touche les bords gauche et bas de la zone, où il n'y a que la mer. */
export const HOENN_FRAME = { x: 0, y: 2075, width: 1300, height: 1120 } as const;

/** Le cadre de Sinnoh (plan 328) : il touche les bords haut et droit de la zone, où il n'y a que la mer. */
export const SINNOH_FRAME = { x: 1550, y: 0, width: 1300, height: 1000 } as const;

/** Le cadre d'Unys (plan 329) : le prototype ne l'a pas, `build-unova-terrain` peint ses calques à cette taille. */
export const UNOVA_FRAME = { x: 0, y: 0, width: 1300, height: 960 } as const;

/**
 * L'esquisse P07c d'Unys (hors git) et la part que la carte en garde : les villes de Noir et Blanc, sans celles de
 * leurs suites. `anchor` : Volucité sur Manhattan.
 */
export const UNOVA_SKETCH = {
  landLayer:
    "assets-src/references/aventure/poc-carte/iterations/p07c-zones/layers/unys/02-terre.png",
  x: 260,
  y: 40,
  scale: 0.75,
  kmPerPixel: 0.155,
  anchor: { x: 1027, y: 960, longitude: -73.97, latitude: 40.75 },
  /** Les collines de New York sont basses à cette échelle. */
  exaggeration: 2.4,
  groves: 0.7,
  desert: { x: 545, y: 590, radiusX: 48, radiusY: 40 },
  /** La Route Victoire. */
  peaks: [{ x: 590, y: 95, radiusX: 85, radiusY: 130, altitude: 1500 }],
  /** Les îlots de la Route 18 et de l'Île Liberté, que l'esquisse n'a pas ou à peine. */
  islets: [
    { x: 912, y: 834, radiusX: 58, radiusY: 24 },
    { x: 430, y: 817, radiusX: 17, radiusY: 13 },
  ],
} as const satisfies TerrainSketch;

/** Le cadre de Kalos (plan 330), peint par `build-kalos-terrain`. */
export const KALOS_FRAME = { x: 0, y: 0, width: 1300, height: 960 } as const;

/** L'esquisse P07c de l'Europe (hors git) et la part de Kalos. `anchor` : Illumis sur Paris. */
export const KALOS_SKETCH = {
  landLayer:
    "assets-src/references/aventure/poc-carte/iterations/p07c-zones/layers/europe-a/02-terre.png",
  x: 390,
  y: 870,
  scale: 1.17,
  kmPerPixel: 1,
  anchor: { x: 986, y: 1179, longitude: 2.35, latitude: 48.6 },
  exaggeration: 1.4,
  /** La Route 13, terre aride à l'ouest d'Illumis. */
  desert: { x: 580, y: 318, radiusX: 58, radiusY: 32 },
  /** La Route Victoire. */
  peaks: [{ x: 928, y: 415, radiusX: 62, radiusY: 78, altitude: 1300 }],
  /** Le Mont-Saint-Michel, où se dresse la Tour de Maîtrise. */
  islets: [{ x: 318, y: 354, radiusX: 17, radiusY: 12 }],
  /** Le sud de Galar, et les îlots qui gênent Yantreizh. */
  drowned: [
    { x: 150, y: 40, radiusX: 420, radiusY: 200 },
    { x: 285, y: 310, radiusX: 38, radiusY: 27 },
  ],
  groves: 0.5,
} as const satisfies TerrainSketch;

/** Pixels de carte par pixel de zone P10 : la carte est deux fois plus grande que Red et les icônes. */
export const WORLD_MAP_SCALE = 2;

/** Dossier hors git du prototype P10 (calques, sprites, `japon.json`). */
export const P10_DIR = "assets-src/references/aventure/poc-carte/iterations/p10-kanto";

/** Dossier hors git du terrain d'Unys, écrit par `build-unova-terrain` aux formats du P10. */
export const P12_UNOVA_DIR = "assets-src/references/aventure/poc-carte/iterations/p12-unys";

/** Dossier hors git du terrain de Kalos, écrit par `build-kalos-terrain` aux formats du P10. */
export const P13_KALOS_DIR = "assets-src/references/aventure/poc-carte/iterations/p13-kalos";

/** Dossier hors git des sprites refaits pour le jeu (arbres, nuages, villes, lieux). */
export const P11_SPRITES_DIR =
  "assets-src/references/aventure/poc-carte/iterations/p11-kanto/sprites";
