import { PLANISPHERE } from "./planisphere";

/** Le trajet d'un voyage au-dessus du planisphère : un arc d'une région à l'autre, en pixels d'image. */
type Point = readonly [x: number, y: number];

export interface FlightPath {
  readonly seconds: number;
  /** Pixels d'écran par pixel d'image, sur un écran de 1080 lignes : un petit trajet se voit de plus près. */
  readonly zoom: number;
  readonly isWestward: boolean;
  /** Où il est à cette part du temps, de 0 à 1 : départ et arrivée en douceur. */
  at(share: number): Point;
}

const PIXELS_PER_SECOND = 260;
const SECONDS = { min: 3.6, max: 8 } as const;
/** L'arc monte d'autant, par pixel parcouru, sans dépasser `MAX_RISE`. */
const RISE = 0.16;
const MAX_RISE = 110;

export function flightPath(from: Point, to: Point): FlightPath {
  const across = to[0] - from[0];
  // La Terre est ronde : au-delà d'un demi-tour, le plus court passe par l'autre bord de l'image.
  const dx =
    Math.abs(across) > PLANISPHERE.width / 2
      ? across - Math.sign(across) * PLANISPHERE.width
      : across;
  const dy = to[1] - from[1];
  const distance = Math.hypot(dx, dy);
  const rise = Math.min(MAX_RISE, distance * RISE);
  return {
    seconds: Math.min(SECONDS.max, SECONDS.min + distance / PIXELS_PER_SECOND),
    zoom: distance < 250 ? 4 : distance < 700 ? 3 : 2,
    isWestward: dx < 0,
    at: (share) => {
      const eased = share * share * (3 - 2 * share);
      return [from[0] + dx * eased, from[1] + dy * eased - Math.sin(eased * Math.PI) * rise];
    },
  };
}
