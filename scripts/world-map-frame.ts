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

/** Les voisins de Kalos sur la même esquisse, en pixels de la zone Europe. */
export const EUROPE_NEIGHBOURS = {
  drowned: [
    // La Grande-Bretagne et l'Irlande, déjà peintes avec Galar.
    { x: 465, y: 756, radiusX: 995, radiusY: 819 },
    // La Norvège, seule sur la mer du Nord.
    { x: 1970, y: 0, radiusX: 600, radiusY: 478 },
  ],
  islets: [
    // Le pied des Pyrénées, du côté de la mer.
    { x: 1290, y: 2425, radiusX: 85, radiusY: 48 },
    // Le Rif : l'esquisse s'arrête au nord de la côte.
    { x: 650, y: 3505, radiusX: 120, radiusY: 95 },
    { x: 810, y: 3470, radiusX: 130, radiusY: 88 },
    { x: 990, y: 3480, radiusX: 150, radiusY: 100 },
  ],
} as const;

/** Le cadre d'Alola (plan 331), peint par `build-alola-terrain`. */
export const ALOLA_FRAME = { x: 0, y: 0, width: 1400, height: 1200 } as const;

const ISLAND_SCALE = 1.6;

/**
 * L'esquisse P07c d'Alola (hors git), île par île : chacune posée sur celle de Hawaï qui l'inspire, puis rapprochée
 * des autres, l'esquisse étant surtout de la mer.
 */
export const ALOLA_SKETCH = {
  landLayer:
    "assets-src/references/aventure/poc-carte/iterations/p07c-zones/layers/alola/02-terre.png",
  islands: [
    {
      // Mele-Mele sur Oahu.
      x: 325,
      y: 110,
      scale: ISLAND_SCALE,
      kmPerPixel: 0.22,
      anchor: { x: 475, y: 240, longitude: -157.97, latitude: 21.48 },
      exaggeration: 1.6,
      area: { left: 170, top: 110, width: 504, height: 408 },
    },
    {
      // Akala sur Maui.
      x: 680,
      y: 115,
      scale: ISLAND_SCALE,
      kmPerPixel: 0.2,
      anchor: { x: 822, y: 275, longitude: -156.35, latitude: 20.8 },
      exaggeration: 0.6,
      area: { left: 780, top: 90, width: 472, height: 504 },
    },
    {
      // Ula-Ula sur l'île d'Hawaï.
      x: 945,
      y: 395,
      scale: ISLAND_SCALE,
      kmPerPixel: 0.55,
      anchor: { x: 1078, y: 537, longitude: -155.45, latitude: 19.6 },
      exaggeration: 0.8,
      area: { left: 800, top: 630, width: 416, height: 456 },
    },
    {
      // Poni sur Kauai.
      x: 75,
      y: 280,
      scale: ISLAND_SCALE,
      kmPerPixel: 0.22,
      anchor: { x: 210, y: 385, longitude: -159.54, latitude: 22.05 },
      exaggeration: 1.2,
      area: { left: 180, top: 640, width: 416, height: 320 },
    },
    {
      // Le Paradis Æther, une île artificielle : plate.
      x: 495,
      y: 455,
      scale: ISLAND_SCALE,
      kmPerPixel: 0.2,
      anchor: { x: 535, y: 490, longitude: -157, latitude: 20.4 },
      exaggeration: 0,
      area: { left: 634, top: 600, width: 128, height: 120 },
    },
  ],
  elevationZoom: 10,
  tropical: true,
  groves: 0.45,
  /** Le Désert Haina. */
  desert: { x: 1060, y: 928, radiusX: 54, radiusY: 34 },
  /** Le Parc Volcanique, à l'est d'Akala. */
  peaks: [{ x: 1165, y: 190, radiusX: 46, radiusY: 52, altitude: 1100 }],
  islets: [],
} as const satisfies TerrainSketch;

/** Le cadre de Galar (plan 332), peint par `build-galar-terrain`. */
export const GALAR_FRAME = { x: 0, y: 0, width: 1070, height: 1136 } as const;

/**
 * L'esquisse P07c de l'Europe (hors git) et la part de Galar : la Grande-Bretagne retournée, le sud en haut.
 * L'Irlande, à l'ouest, est à l'endroit.
 */
export const GALAR_SKETCH = {
  landLayer: KALOS_SKETCH.landLayer,
  x: 160,
  y: 30,
  scale: 1.11,
  // Calé sur la vraie côte, qu'il recouvre à 81 % (86 % pour l'Irlande).
  kmPerPixel: 0.92,
  anchor: { x: 650, y: 545, longitude: -2.4, latitude: 54.35 },
  southUp: true,
  west: {
    until: 412,
    kmPerPixel: 0.98,
    anchor: { x: 215, y: 685, longitude: -8.07, latitude: 53.4 },
  },
  exaggeration: 1.5,
  /** Les monts enneigés de la Route 10. */
  peaks: [
    { x: 457, y: 230, radiusX: 41, radiusY: 33, altitude: 2500 },
    { x: 498, y: 252, radiusX: 41, radiusY: 38, altitude: 3900 },
    { x: 515, y: 283, radiusX: 33, radiusY: 35, altitude: 3300 },
    { x: 602, y: 206, radiusX: 36, radiusY: 33, altitude: 3300 },
    { x: 630, y: 234, radiusX: 39, radiusY: 33, altitude: 4000 },
    { x: 669, y: 261, radiusX: 48, radiusY: 31, altitude: 3700 },
    { x: 725, y: 278, radiusX: 44, radiusY: 26, altitude: 2900 },
  ],
  /** La pointe où tourne la Route 4, à l'ouest de Greenbury. */
  islets: [{ x: 411, y: 585, radiusX: 21, radiusY: 18 }],
  /** La côte de Kalos. */
  drowned: [{ x: 946, y: 1094, radiusX: 345, radiusY: 222 }],
  groves: 0.5,
} as const satisfies TerrainSketch;

/** Le cadre de Paldea (plan 333), peint par `build-paldea-terrain`. */
export const PALDEA_FRAME = { x: 0, y: 0, width: 1420, height: 1160 } as const;

/**
 * L'esquisse P07c de l'Europe (hors git) et la part de Paldea, sur toute la péninsule Ibérique ; un seul morceau posé à
 * l'écart du bord gauche, l'esquisse n'y ayant presque pas de mer. `anchor` : le centre de la péninsule.
 */
export const PALDEA_SKETCH = {
  landLayer: KALOS_SKETCH.landLayer,
  islands: [
    {
      x: 0,
      y: 1700,
      scale: 1.15,
      kmPerPixel: 1.1,
      anchor: { x: 530, y: 2175, longitude: -3.7, latitude: 39.95 },
      exaggeration: 1.1,
      area: { left: 150, top: 40, width: 1270, height: 1102 },
    },
  ],
  groves: 0.4,
  /** Le Désert Rôtissable. */
  desert: { x: 440, y: 575, radiusX: 92, radiusY: 50 },
  peaks: [
    // Le Mont Nappé.
    { x: 720, y: 300, radiusX: 95, radiusY: 90, altitude: 3000 },
    { x: 810, y: 370, radiusX: 120, radiusY: 80, altitude: 3300 },
    { x: 850, y: 230, radiusX: 120, radiusY: 95, altitude: 3000 },
    // Le bord du grand cratère.
    { x: 760, y: 566, radiusX: 78, radiusY: 42, altitude: 2500 },
    { x: 838, y: 596, radiusX: 62, radiusY: 54, altitude: 2500 },
    { x: 874, y: 658, radiusX: 48, radiusY: 66, altitude: 2500 },
    { x: 840, y: 722, radiusX: 62, radiusY: 52, altitude: 2500 },
    { x: 760, y: 752, radiusX: 80, radiusY: 40, altitude: 2500 },
    { x: 682, y: 722, radiusX: 62, radiusY: 52, altitude: 2500 },
    { x: 648, y: 658, radiusX: 48, radiusY: 66, altitude: 2500 },
    { x: 684, y: 596, radiusX: 62, radiusY: 54, altitude: 2500 },
  ],
  islets: [
    // Un étang sous la route de Mesaledo à Sevaro, comblé.
    { x: 687, y: 820, radiusX: 34, radiusY: 34 },
    // Les Pyrénées, soudées à celles de Kalos : sans elles, la mer passe entre les deux.
    { x: 1095, y: 232, radiusX: 95, radiusY: 42 },
    { x: 1165, y: 255, radiusX: 75, radiusY: 50 },
  ],
  /** Le sud de Kalos, au-delà des Pyrénées, et l'Afrique. */
  drowned: [
    // Au nord des Pyrénées, que les deux esquisses dessinent : l'ouest de la chaîne vient d'ici, l'est de Kalos.
    { x: 1180, y: 40, radiusX: 225, radiusY: 100 },
    { x: 1395, y: 40, radiusX: 158, radiusY: 173 },
    { x: 968, y: 82, radiusX: 60, radiusY: 42 },
    { x: 1320, y: 225, radiusX: 150, radiusY: 66 },
    { x: 1330, y: 1140, radiusX: 370, radiusY: 185 },
    { x: 600, y: 1125, radiusX: 60, radiusY: 40 },
  ],
} as const satisfies TerrainSketch;

/** Dossier hors git du prototype P10 (calques, sprites, `japon.json`). */
export const P10_DIR = "assets-src/references/aventure/poc-carte/iterations/p10-kanto";
/** Le terrain du Japon d'un seul tenant : reliefs fondus et mer repeinte (`outils/peindre.py`). */
export const P17_JAPAN_DIR = "assets-src/references/aventure/poc-carte/iterations/p17-japon";

/** Dossier hors git du terrain d'Unys, écrit par `build-unova-terrain` aux formats du P10. */
export const P18_UNOVA_DIR =
  "assets-src/references/aventure/poc-carte/iterations/p18-regions/unova";

/** Dossier hors git du terrain de Kalos, écrit par `build-kalos-terrain` aux formats du P10. */
export const P18_KALOS_DIR =
  "assets-src/references/aventure/poc-carte/iterations/p18-regions/kalos";

/** Dossier hors git du terrain d'Alola, écrit par `build-alola-terrain` aux formats du P10. */
export const P18_ALOLA_DIR =
  "assets-src/references/aventure/poc-carte/iterations/p18-regions/alola";

/** Dossier hors git du terrain de Galar, écrit par `build-galar-terrain` aux formats du P10. */
export const P18_GALAR_DIR =
  "assets-src/references/aventure/poc-carte/iterations/p21-europe-relief/galar";

/** Dossier hors git du terrain de Paldea, écrit par `build-paldea-terrain` aux formats du P10. */
export const P18_PALDEA_DIR =
  "assets-src/references/aventure/poc-carte/iterations/p18-regions/paldea";

/** Dossier hors git des sprites refaits pour le jeu (arbres, nuages, villes, lieux). */
export const P11_SPRITES_DIR =
  "assets-src/references/aventure/poc-carte/iterations/p11-kanto/sprites";

/** Calques de l'Europe, ses voisins compris (`build-zone-terrain.ts`). */
export const P20_EUROPE_DIR =
  "assets-src/references/aventure/poc-carte/iterations/p21-europe-relief/zone";

/** Calques des autres zones entières hors du Japon (`build-zone-terrain.ts`). */
export const P19_ZONES_DIR = "assets-src/references/aventure/poc-carte/iterations/p19-zones";
