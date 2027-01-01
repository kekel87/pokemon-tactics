import { AdventureRegionId } from "@pokemon-tactic/data";
import { SiteLabelPlacement } from "./site-label-placement";

/** Un point de la carte, en pixels de carte. */
interface MapPoint {
  readonly x: number;
  readonly y: number;
}

/**
 * Ce qui change d'une carte de région à l'autre à l'écran (plan 322) ; tout le reste est commun
 * (`constants.ts`).
 */
export interface RegionMapLook {
  /** Où se nomme un lieu traversé, par clé de nom ; absent, sous son entrée du haut. */
  readonly siteLabels: Readonly<Record<string, SiteLabelPlacement>>;
  /** Pied des bateaux à quai, qui tanguent. */
  readonly ships: readonly MapPoint[];
  /** Cratère des volcans, pied de leur panache ; le relief le peint là (`scripts/world-map-relief.ts`). */
  readonly volcanoes: readonly MapPoint[];
}

/** Cratère du volcan de Cramois'Île, au nord de la ville posée à son pied. */
export const CINNABAR_CRATER = { x: 803, y: 1255 } as const satisfies MapPoint;

export const REGION_MAP_LOOKS: Readonly<Record<AdventureRegionId, RegionMapLook>> = {
  [AdventureRegionId.Kanto]: {
    siteLabels: {
      "mt-moon": SiteLabelPlacement.Below,
      "seafoam-islands": SiteLabelPlacement.Between,
      "digletts-cave": SiteLabelPlacement.Each,
    },
    // L'Océane, à l'ouest de Carmin sur Mer (recette du 2026-12-01).
    ships: [{ x: 1314, y: 1019 }],
    volcanoes: [CINNABAR_CRATER],
  },
  [AdventureRegionId.Johto]: {
    siteLabels: {},
    ships: [],
    volcanoes: [],
  },
  [AdventureRegionId.Hoenn]: {
    siteLabels: {},
    // Le cratère du Mont Chimnée, déjà peint par le prototype.
    ships: [],
    volcanoes: [{ x: 1237, y: 588 }],
  },
  [AdventureRegionId.Sinnoh]: {
    siteLabels: {},
    ships: [],
    volcanoes: [],
  },
  [AdventureRegionId.Unova]: {
    siteLabels: {},
    ships: [],
    volcanoes: [],
  },
  [AdventureRegionId.Kalos]: {
    siteLabels: {},
    ships: [],
    volcanoes: [],
  },
  [AdventureRegionId.Alola]: {
    siteLabels: {},
    ships: [],
    volcanoes: [],
  },
  [AdventureRegionId.Paldea]: {
    siteLabels: {},
    ships: [],
    volcanoes: [],
  },
  [AdventureRegionId.Galar]: {
    siteLabels: {},
    ships: [],
    volcanoes: [],
  },
};
