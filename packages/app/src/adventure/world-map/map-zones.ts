import { AdventureRegionId } from "@pokemon-tactic/data";
import type { CloudFront } from "./cloud-bank";

/** Pixels de carte par pixel de calque : la carte est deux fois plus grande que Red et les icônes. */
export const WORLD_MAP_SCALE = 2;

interface Corner {
  readonly x: number;
  readonly y: number;
}

/**
 * Une terre entourée de mer, d'une ou plusieurs régions : ce que l'écran montre d'un coup. Tout est en pixels de
 * calque. Au bord, la mer est profonde ou les nuages cachent tout (`clouds`) : au-delà, l'écran les prolonge sans
 * raccord.
 */
export interface MapZone {
  /** Nom de l'atlas et de son manifeste, écrits par `scripts/pack-world-map.ts`. */
  readonly atlas: string;
  readonly width: number;
  readonly height: number;
  /** Ses régions et le coin du cadre de chacune (`scripts/world-map-frame.ts`), la première sur le dessus. */
  readonly corners: ReadonlyMap<AdventureRegionId, Corner>;
  /** La terre voisine que le jeu n'a pas disparaît derrière ce front de nuages. */
  readonly clouds?: CloudFront;
}

export const JAPAN: MapZone = {
  atlas: "world-map-japan",
  width: 2850,
  height: 3195,
  corners: new Map([
    [AdventureRegionId.Kanto, { x: 1150, y: 1400 }],
    [AdventureRegionId.Johto, { x: 550, y: 1450 }],
    [AdventureRegionId.Hoenn, { x: 0, y: 2075 }],
    [AdventureRegionId.Sinnoh, { x: 1550, y: 0 }],
  ]),
};

/** Galar au nord, Kalos au sud de la Manche, Paldea derrière les Pyrénées. */
export const EUROPE: MapZone = {
  atlas: "world-map-europe",
  width: 2280,
  height: 3610,
  corners: new Map([
    [AdventureRegionId.Galar, { x: 442, y: 250 }],
    [AdventureRegionId.Kalos, { x: 687, y: 1248 }],
    [AdventureRegionId.Paldea, { x: 100, y: 2180 }],
  ]),
  // De la mer du Nord à l'Allemagne, aux Alpes et à l'Italie, puis l'Afrique du Nord jusqu'à l'Atlantique.
  clouds: [
    [30_000, -14_000],
    [5000, -1500],
    [3000, -300],
    [2400, 180],
    [2120, 470],
    [2010, 800],
    [1960, 1120],
    [2020, 1400],
    [2030, 1700],
    [2100, 1950],
    [2130, 2200],
    [2110, 2600],
    [2090, 2900],
    [1960, 3130],
    [1750, 3260],
    [1400, 3330],
    [1000, 3435],
    [700, 3450],
    [430, 3480],
    [330, 3620],
    [260, 3960],
    [100, 4600],
    [-1500, 8000],
    [-9000, 30_000],
    [30_000, 30_000],
  ],
};

export const UNOVA: MapZone = {
  atlas: "world-map-unova",
  width: 1860,
  height: 1440,
  corners: new Map([[AdventureRegionId.Unova, { x: 290, y: 290 }]]),
};

export const ALOLA: MapZone = {
  atlas: "world-map-alola",
  width: 1600,
  height: 1400,
  corners: new Map([[AdventureRegionId.Alola, { x: 100, y: 100 }]]),
};

/** Toutes les zones. */
export const MAP_ZONES: readonly MapZone[] = [JAPAN, EUROPE, UNOVA, ALOLA];

const ZONES: Readonly<Record<AdventureRegionId, MapZone>> = {
  [AdventureRegionId.Kanto]: JAPAN,
  [AdventureRegionId.Johto]: JAPAN,
  [AdventureRegionId.Hoenn]: JAPAN,
  [AdventureRegionId.Sinnoh]: JAPAN,
  [AdventureRegionId.Unova]: UNOVA,
  [AdventureRegionId.Kalos]: EUROPE,
  [AdventureRegionId.Alola]: ALOLA,
  [AdventureRegionId.Galar]: EUROPE,
  [AdventureRegionId.Paldea]: EUROPE,
};

export const zoneOf = (region: AdventureRegionId): MapZone => ZONES[region];
