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
  /** Nom de l'atlas et de son manifeste, écrits par `scripts/pack-world-map.ts`. */
  readonly atlas: string;
  /** Où se nomme un lieu traversé, par clé de nom ; absent, sous son entrée du haut. */
  readonly siteLabels: Readonly<Record<string, SiteLabelPlacement>>;
  /** La carte se voit aussi de loin, en entier : celle du Japon. */
  readonly hasOverview: boolean;
  /** Pied des bateaux à quai, qui tanguent. */
  readonly ships: readonly MapPoint[];
  /** Cratère des volcans, pied de leur panache ; le relief le peint là (`scripts/world-map-relief.ts`). */
  readonly volcanoes: readonly MapPoint[];
}

/** Cratère du volcan de Cramois'Île, au nord de la ville posée à son pied. */
export const CINNABAR_CRATER = { x: 803, y: 1255 } as const satisfies MapPoint;

/** Kanto, Johto, Hoenn et Sinnoh tiennent sur une seule carte (`japan-map.ts`). */
export const JAPAN_ATLAS = "world-map-japan";

export const REGION_MAP_LOOKS: Readonly<Record<AdventureRegionId, RegionMapLook>> = {
  [AdventureRegionId.Kanto]: {
    atlas: JAPAN_ATLAS,
    siteLabels: {
      "mt-moon": SiteLabelPlacement.Below,
      "seafoam-islands": SiteLabelPlacement.Between,
      "digletts-cave": SiteLabelPlacement.Each,
    },
    // L'Océane, à l'ouest de Carmin sur Mer (recette du 2026-12-01).
    ships: [{ x: 1314, y: 1019 }],
    hasOverview: false,
    volcanoes: [CINNABAR_CRATER],
  },
  [AdventureRegionId.Johto]: {
    atlas: JAPAN_ATLAS,
    siteLabels: {},
    ships: [],
    hasOverview: false,
    volcanoes: [],
  },
  [AdventureRegionId.Hoenn]: {
    atlas: JAPAN_ATLAS,
    siteLabels: {},
    // Le cratère du Mont Chimnée, déjà peint par le prototype.
    ships: [],
    hasOverview: false,
    volcanoes: [{ x: 1237, y: 588 }],
  },
  [AdventureRegionId.Sinnoh]: {
    atlas: JAPAN_ATLAS,
    siteLabels: {},
    ships: [],
    hasOverview: false,
    volcanoes: [],
  },
  [AdventureRegionId.Unova]: {
    atlas: "world-map-unova",
    siteLabels: {},
    ships: [],
    hasOverview: false,
    volcanoes: [],
  },
  [AdventureRegionId.Kalos]: {
    atlas: "world-map-kalos",
    siteLabels: {},
    ships: [],
    hasOverview: false,
    volcanoes: [],
  },
  [AdventureRegionId.Alola]: {
    atlas: "world-map-alola",
    siteLabels: {},
    ships: [],
    hasOverview: false,
    volcanoes: [],
  },
  [AdventureRegionId.Paldea]: {
    atlas: "world-map-paldea",
    siteLabels: {},
    ships: [],
    hasOverview: false,
    volcanoes: [],
  },
  [AdventureRegionId.Galar]: {
    atlas: "world-map-galar",
    siteLabels: {},
    ships: [],
    hasOverview: false,
    volcanoes: [],
  },
};
