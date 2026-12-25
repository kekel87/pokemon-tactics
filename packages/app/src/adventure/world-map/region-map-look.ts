import { AdventureRegionId } from "@pokemon-tactic/data";
import { SiteLabelPlacement } from "./site-label-placement";

/** Un point de la carte, en pixels de carte. */
interface MapPoint {
  readonly x: number;
  readonly y: number;
}

/** Une couture du calque de terre : la brume se pose le long du tracé, `radius` = demi-largeur. */
export interface MistSeam {
  readonly points: readonly (readonly [number, number])[];
  readonly radius: number;
}

/**
 * Ce qui change d'une carte de région à l'autre à l'écran (plan 322) ; tout le reste est commun
 * (`constants.ts`). Les coutures se relèvent sur le calque de terre recadré (`scripts/world-map-frame.ts`).
 */
export interface RegionMapLook {
  /** Nom de l'atlas et de son manifeste, écrits par `scripts/pack-world-map.ts`. */
  readonly atlas: string;
  /** Où se nomme un lieu traversé, par clé de nom ; absent, sous son entrée du haut. */
  readonly siteLabels: Readonly<Record<string, SiteLabelPlacement>>;
  readonly mistSeams: readonly MistSeam[];
  /** Pied d'un bateau à quai, qui tangue. */
  readonly ship?: MapPoint;
  /** Cratère d'un volcan, pied de son panache ; le relief le peint là (`scripts/world-map-relief.ts`). */
  readonly volcano?: MapPoint;
}

/** Cratère du volcan de Cramois'Île, au nord de la ville posée à son pied. */
export const CINNABAR_CRATER = { x: 803, y: 1255 } as const satisfies MapPoint;

export const REGION_MAP_LOOKS: Readonly<Record<AdventureRegionId, RegionMapLook>> = {
  [AdventureRegionId.Kanto]: {
    atlas: "world-map",
    siteLabels: {
      "mt-moon": SiteLabelPlacement.Below,
      "seafoam-islands": SiteLabelPlacement.Between,
      "digletts-cave": SiteLabelPlacement.Each,
    },
    mistSeams: [
      // Ouest : la couture verticale entre la Kanto du prototype et la vraie terre, puis la côte droite.
      {
        points: [
          [566, 220],
          [566, 1000],
        ],
        radius: 44,
      },
      {
        points: [
          [682, 1030],
          [682, 1300],
        ],
        radius: 40,
      },
      // Est : l'aplat vert sans relief au bord de la mer.
      {
        points: [
          [1730, 470],
          [1730, 930],
        ],
        radius: 75,
      },
    ],
    // L'Océane, à l'ouest de Carmin sur Mer (recette du 2026-12-01).
    ship: { x: 1314, y: 1019 },
    volcano: CINNABAR_CRATER,
  },
  [AdventureRegionId.Johto]: {
    atlas: "world-map-johto",
    siteLabels: {},
    mistSeams: [
      // Ouest : la Johto du prototype contre la vraie terre, de la montagne enneigée à la baie.
      {
        points: [
          [647, 640],
          [647, 950],
        ],
        radius: 44,
      },
      // Sud : le trait droit au-dessus de la presqu'île.
      {
        points: [
          [960, 1430],
          [1320, 1436],
        ],
        radius: 40,
      },
    ],
  },
  [AdventureRegionId.Hoenn]: {
    atlas: "world-map-hoenn",
    siteLabels: {},
    mistSeams: [
      // En haut à droite : la Johto du prototype contre la vraie terre.
      {
        points: [
          [2060, 185],
          [2420, 185],
        ],
        radius: 44,
      },
    ],
    // Le cratère du Mont Chimnée, déjà peint par le prototype.
    volcano: { x: 1237, y: 588 },
  },
  [AdventureRegionId.Sinnoh]: { atlas: "world-map-sinnoh", siteLabels: {}, mistSeams: [] },
  [AdventureRegionId.Unova]: { atlas: "world-map-unova", siteLabels: {}, mistSeams: [] },
  [AdventureRegionId.Kalos]: { atlas: "world-map-kalos", siteLabels: {}, mistSeams: [] },
  [AdventureRegionId.Alola]: { atlas: "world-map-alola", siteLabels: {}, mistSeams: [] },
  [AdventureRegionId.Paldea]: { atlas: "world-map-paldea", siteLabels: {}, mistSeams: [] },
  [AdventureRegionId.Galar]: { atlas: "world-map-galar", siteLabels: {}, mistSeams: [] },
};
