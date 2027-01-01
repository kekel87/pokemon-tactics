import type { AdventureRegionId } from "@pokemon-tactic/data";

/** Le planisphère peint par `scripts/build-planisphere.ts` ; toutes les places s'y lisent en pixels. */
export const PLANISPHERE = {
  url: "assets/world-map/planisphere.png",
  width: 1920,
  height: 1080,
} as const;

type Point = readonly [x: number, y: number];

interface RegionPlace {
  /** La région elle-même, donnée par le script. */
  readonly pin: Point;
  /** Le centre de son étiquette, au large : au Japon, quatre régions se touchent. */
  readonly label: Point;
}

export const REGION_PLACES: Readonly<Record<AdventureRegionId, RegionPlace>> = {
  kanto: { pin: [1675, 487], label: [1810, 462] },
  johto: { pin: [1609, 511], label: [1740, 600] },
  hoenn: { pin: [1554, 537], label: [1520, 690] },
  sinnoh: { pin: [1704, 361], label: [1810, 318] },
  unova: { pin: [505, 431], label: [555, 565] },
  kalos: { pin: [932, 382], label: [765, 372] },
  alola: { pin: [67, 557], label: [120, 650] },
  galar: { pin: [891, 281], label: [765, 230] },
  paldea: { pin: [869, 477], label: [750, 530] },
};
