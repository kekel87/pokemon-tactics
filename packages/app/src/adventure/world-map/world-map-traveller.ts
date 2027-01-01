import {
  TRAVEL_SPEED,
  travelSpeedFactor,
  WorldMapEdgeKind,
  type WorldMapGraph,
  type WorldMapPoint,
  type WorldMapStep,
} from "@pokemon-tactic/core";
import { ScreenDirection } from "../../input/input-router";
import type { Ride } from "../story/ride";

/** Un point le long d'un tracé, avec la direction du segment où il tombe. */
interface PointAlong {
  readonly x: number;
  readonly y: number;
  readonly dx: number;
  readonly dy: number;
}

function pointAlong(points: readonly WorldMapPoint[], distance: number): PointAlong {
  let rest = distance;
  for (let i = 1; i < points.length; i++) {
    const [startX, startY] = points[i - 1] ?? [0, 0];
    const [endX, endY] = points[i] ?? [0, 0];
    const length = Math.hypot(endX - startX, endY - startY);
    if (rest <= length && length > 0) {
      const share = rest / length;
      return {
        x: startX + (endX - startX) * share,
        y: startY + (endY - startY) * share,
        dx: endX - startX,
        dy: endY - startY,
      };
    }
    rest -= length;
  }
  const [startX, startY] = points[Math.max(0, points.length - 2)] ?? [0, 0];
  const [endX, endY] = points[points.length - 1] ?? [0, 0];
  return { x: endX, y: endY, dx: endX - startX, dy: endY - startY };
}

/** Un vol : Red quitte les chemins, porté en ligne droite. */
interface Flight {
  /** D'une ville à l'autre, un départ pour une autre région, ou l'arrivée de ce voyage. */
  readonly kind: "trip" | "departure" | "landing";
  /** La ville où il se pose ; `null` au départ : il ne se pose pas. */
  readonly to: string | null;
  readonly from: WorldMapPoint;
  readonly target: WorldMapPoint;
  readonly seconds: number;
  elapsed: number;
}

/** Un vol dure selon sa distance, en pixels de carte par seconde, sans jamais traîner. */
const FLIGHT_SPEED = 900;
const FLIGHT_SECONDS = { min: 1.4, max: 3.2 } as const;
/** Le départ pour une autre région : sa durée, la part où il monte sur place, et ce qu'il monte par pixel parcouru. */
const DEPARTURE = { seconds: 1.5, climb: 0.35, rise: 0.25 } as const;
/** L'arrivée : sa durée, et d'où il vient, en pixels de carte. */
const LANDING = { seconds: 1.4, distance: 320, above: 110 } as const;
/** La part du chemin faite à cette part du temps : il part et se pose en douceur. */
const FLIGHT_EASE: Readonly<Record<Flight["kind"], (share: number) => number>> = {
  trip: (share) => share * share * (3 - 2 * share),
  departure: (share) => Math.max(0, (share - DEPARTURE.climb) / (1 - DEPARTURE.climb)) ** 2,
  landing: (share) => 1 - (1 - share) ** 2,
};
/** La hauteur, de 0 à 1, à cette part du temps. */
const FLIGHT_ALTITUDE: typeof FLIGHT_EASE = {
  trip: (share) => Math.min(1, Math.sin(share * Math.PI) * 1.6),
  departure: (share) => Math.min(1, share / DEPARTURE.climb),
  landing: (share) => 1 - share * share,
};
/** La caméra suit un vol sans se laisser distancer. */
const FLIGHT_PACE = 8;

/** Red sur la carte du monde : son nœud, sa position, le trajet en cours le long des `WorldMapStep`. */
export class WorldMapTraveller {
  node: string;
  x: number;
  y: number;
  direction: ScreenDirection = ScreenDirection.Down;
  walkTime = 0;
  /** Liaison en cours de parcours, `null` à l'arrêt. */
  segment: WorldMapStep | null = null;
  progress = 0;
  private flight: Flight | null = null;
  private queue: WorldMapStep[] = [];
  /**
   * Consulté à chaque nœud atteint (Aventure, plan 255) : vrai arrête Red ici (dresseur, rencontre,
   * passage fermé par la trame). `next` est le nœud suivant du trajet, `null` à l'arrivée.
   */
  arrivalGuard: ((node: string, next: string | null) => boolean) | null = null;
  /** Red roule-t-il de cette étape à la suivante ? */
  rides: (from: string, to: string) => boolean = () => false;
  /** Ce que Red a sorti pour rouler : sa Bicyclette ou une monture. */
  rideOut: () => Ride | null = () => null;

  constructor(
    private readonly graph: WorldMapGraph,
    start: string,
  ) {
    const node = graph.node(start);
    this.node = start;
    this.x = node.x;
    this.y = node.y;
  }

  /** Le nœud d'où part un nouveau trajet : celui où Red s'arrête, ou celui qu'il est en train de rejoindre. */
  get origin(): string {
    return this.flight?.to ?? this.segment?.to ?? this.node;
  }

  /** Sous terre : sur un souterrain, ou arrêté dans une salle de grotte, entrée comprise. */
  get underground(): boolean {
    return this.segment
      ? this.segment.edge.kind === WorldMapEdgeKind.Tunnel
      : this.graph.isUnderground(this.node);
  }

  /** Encore à pied sur une liaison d'eau, entre un lieu et son rivage. */
  get onLanding(): boolean {
    return (this.segment?.edge.landings ?? []).some(
      ([town, shore]) =>
        town !== undefined &&
        shore !== undefined &&
        this.x >= Math.min(town[0], shore[0]) &&
        this.x <= Math.max(town[0], shore[0]) &&
        this.y >= Math.min(town[1], shore[1]) &&
        this.y <= Math.max(town[1], shore[1]),
    );
  }

  get moving(): boolean {
    return this.segment !== null || this.flight !== null;
  }

  /** La hauteur du vol, de 0 à 1 : il monte, plane, puis se pose s'il arrive ; `null` au sol. */
  get altitude(): number | null {
    if (this.flight === null) {
      return null;
    }
    const share = Math.min(1, this.flight.elapsed / this.flight.seconds);
    return FLIGHT_ALTITUDE[this.flight.kind](share);
  }

  /** Combien de fois plus vite qu'à pied Red avance : ses pas et la caméra suivent. */
  get speedFactor(): number {
    return this.segment === null
      ? 1
      : travelSpeedFactor(this.segment.edge.kind, this.rides(this.node, this.segment.to));
  }

  /** La vitesse de Red par rapport à la marche, bateau et train compris : la caméra la suit. */
  get pace(): number {
    if (this.flight !== null) {
      return FLIGHT_PACE;
    }
    return this.segment === null
      ? 1
      : (TRAVEL_SPEED[this.segment.edge.kind] * this.speedFactor) /
          TRAVEL_SPEED[WorldMapEdgeKind.Road];
  }

  /** Ce sur quoi Red se dessine : à l'arrêt, et là où il roule vraiment. */
  get ride(): Ride | null {
    return this.segment === null || this.speedFactor > 1 ? this.rideOut() : null;
  }

  /** Le nœud où le trajet en cours s'arrête, `null` à l'arrêt. */
  get destination(): string | null {
    return this.flight?.to ?? (this.queue.at(-1) ?? this.segment)?.to ?? null;
  }

  /** Part sur `path` (qui commence à `origin`) ; un trajet vide arrête Red au prochain nœud. */
  follow(path: readonly WorldMapStep[]): void {
    this.queue = [...path];
    if (!this.segment) {
      this.startNextSegment();
    }
  }

  /**
   * Prend le trajet demandé par le joueur (`null` : injoignable) ; rend faux s'il ne change rien. Vide pendant la
   * marche, il désigne l'étape que Red rejoint : il s'y arrête.
   */
  redirect(path: readonly WorldMapStep[] | null): boolean {
    if (path === null || this.flight !== null || (path.length === 0 && !this.moving)) {
      return false;
    }
    this.follow(path);
    return true;
  }

  /** S'envole à `distance` pixels de carte (à gauche si elle est négative), sans retour. Rend la durée, en secondes. */
  flyAway(distance: number): number {
    this.queue = [];
    this.segment = null;
    this.flight = {
      kind: "departure",
      to: null,
      from: [this.x, this.y],
      target: [this.x + distance, this.y - Math.abs(distance) * DEPARTURE.rise],
      seconds: DEPARTURE.seconds,
      elapsed: 0,
    };
    this.direction = distance < 0 ? ScreenDirection.Left : ScreenDirection.Right;
    return DEPARTURE.seconds;
  }

  /** Arrive d'une autre région et se pose là où Red se tient. */
  land(isWestward: boolean): void {
    const { x, y } = this.graph.node(this.node);
    const side = isWestward ? 1 : -1;
    const from = [x + side * LANDING.distance, y - LANDING.above] as const;
    this.flight = {
      kind: "landing",
      to: this.node,
      from,
      target: [x, y],
      seconds: LANDING.seconds,
      elapsed: 0,
    };
    [this.x, this.y] = from;
    this.direction = isWestward ? ScreenDirection.Left : ScreenDirection.Right;
  }

  /** S'envole pour `to`, à l'arrêt seulement. */
  flyTo(to: string): void {
    if (this.moving || to === this.node) {
      return;
    }
    const town = this.graph.node(to);
    const seconds = Math.hypot(town.x - this.x, town.y - this.y) / FLIGHT_SPEED;
    this.flight = {
      kind: "trip",
      to,
      from: [this.x, this.y],
      target: [town.x, town.y],
      seconds: Math.min(FLIGHT_SECONDS.max, Math.max(FLIGHT_SECONDS.min, seconds)),
      elapsed: 0,
    };
    this.direction = town.x < this.x ? ScreenDirection.Left : ScreenDirection.Right;
  }

  private updateFlight(flight: Flight, deltaSeconds: number): boolean {
    flight.elapsed += deltaSeconds;
    const { kind, to, seconds, elapsed } = flight;
    const [targetX, targetY] = flight.target;
    const share = Math.min(1, elapsed / seconds);
    if (share < 1 || to === null) {
      const eased = FLIGHT_EASE[kind](share);
      const [x, y] = flight.from;
      this.x = x + (targetX - x) * eased;
      this.y = y + (targetY - y) * eased;
      return false;
    }
    this.flight = null;
    this.node = to;
    this.x = targetX;
    this.y = targetY;
    this.direction = ScreenDirection.Down;
    if (kind === "trip") {
      this.arrivalGuard?.(to, null);
    }
    return true;
  }

  /** Avance de `deltaSeconds` secondes ; rend vrai quand Red atteint un nœud (le panneau change). */
  update(deltaSeconds: number): boolean {
    if (this.flight !== null) {
      return this.updateFlight(this.flight, deltaSeconds);
    }
    const segment = this.segment;
    if (!segment) {
      return false;
    }
    const strideSeconds = deltaSeconds * this.speedFactor;
    this.progress += TRAVEL_SPEED[segment.edge.kind] * strideSeconds;
    this.walkTime += strideSeconds;
    if (this.progress >= segment.edge.length) {
      const arrived = this.graph.node(segment.to);
      this.node = segment.to;
      this.x = arrived.x;
      this.y = arrived.y;
      if (this.arrivalGuard?.(segment.to, this.queue[0]?.to ?? null) === true) {
        this.queue = [];
      }
      this.startNextSegment();
      return true;
    }
    const point = pointAlong(segment.points, this.progress);
    this.x = point.x;
    this.y = point.y;
    if (Math.abs(point.dx) > Math.abs(point.dy) * 1.15) {
      this.direction = point.dx > 0 ? ScreenDirection.Right : ScreenDirection.Left;
    } else if (Math.abs(point.dy) > 0.01) {
      this.direction = point.dy > 0 ? ScreenDirection.Down : ScreenDirection.Up;
    }
    return false;
  }

  private startNextSegment(): void {
    this.segment = this.queue.shift() ?? null;
    this.progress = 0;
  }
}
