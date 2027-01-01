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
  kanto: { pin: [959, 487], label: [1115, 455] },
  johto: { pin: [893, 511], label: [1065, 595] },
  hoenn: { pin: [838, 537], label: [865, 685] },
  sinnoh: { pin: [987, 361], label: [1125, 315] },
  unova: { pin: [1709, 431], label: [1800, 560] },
  kalos: { pin: [215, 382], label: [400, 330] },
  alola: { pin: [1270, 557], label: [1335, 665] },
  galar: { pin: [175, 286], label: [110, 190] },
  paldea: { pin: [154, 473], label: [110, 610] },
};
