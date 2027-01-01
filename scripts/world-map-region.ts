import { WORLD_MAP_SCALE } from "../packages/app/src/adventure/world-map/map-zones.js";
import type { PlaceStyle } from "../packages/core/src/adventure/place-style.js";
import type { TownSize } from "../packages/core/src/adventure/town-size.js";
import { WorldMapEdgeKind } from "../packages/core/src/adventure/world-map-edge-kind.js";

/** Ce qu'une région retouche au prototype P10 pour devenir sa carte (plan 322). */

export type Point = readonly [number, number];

/** Une coordonnée d'un coude, ou celle d'une extrémité du tracé. */
export type Coordinate = number | "from" | "to";

/**
 * Lieux qu'on traverse, découpés en salles (plan 254, `decision-1232`) : une par étage du canon (Let's Go), au
 * moins trois, et 4 pour la Grotte Taupiqueur, longue (choix de design). Les deux entrées comptent pour la première
 * et la dernière salle, avec au moins une salle entre elles (recette du 2026-12-06). Pixels de carte.
 * `ends` : nœuds gardés aux deux bouts ; `removed` : nœuds remplacés (l'ancien point du lieu, l'étape de la
 * Route 20 posée sur l'île) ; `corners` : coudes du tracé entre les deux bouts, en angles droits ; `entrances` :
 * entrées posées sur le tracé, reliées aux bouts par `outside`, ou prenant la place d'un bout (croisement de la
 * Grotte Sombre avec l'accès à la Centrale, entrées de la Grotte Taupiqueur) ; `steps` : les salles entre les
 * entrées, dans l'ordre du tracé. Le Mont Sélénite, la Grotte Sombre, la Route Victoire et la Forêt de Jade
 * tiennent en ligne droite entre deux étapes de route ; les Îles Écume font une boucle dans l'île.
 */
export interface Crossing {
  readonly name: string;
  readonly style: typeof PlaceStyle.Cave | typeof PlaceStyle.Forest;
  readonly ends: readonly [string, string];
  readonly removed: readonly string[];
  readonly corners: readonly Point[];
  readonly entrances: {
    readonly mouths: readonly [Entrance, Entrance];
    readonly outside: "road" | "surf";
  };
  readonly steps: readonly Point[];
}

/** `at` : la position de l'entrée, ou l'id du bout dont elle prend la place et les liaisons. */
export interface Entrance {
  readonly id: string;
  readonly at: Point | string;
}

/** Une étape posée à la main, en pixels de carte. */
export interface AddedStep {
  readonly id: string;
  readonly route: number;
  readonly at: Point;
  /** La clé de nom d'une route sans numéro. */
  readonly area?: string;
  readonly water?: true;
}

/** Une ville ou un lieu posé à la main, en pixels de carte. */
export type AddedSite = { readonly id: string; readonly at: Point } & (
  | { readonly size: TownSize }
  | { readonly style: PlaceStyle }
);

/** Une liaison posée à la main ; droite, ou coudée par `elbows`. */
export interface AddedLink {
  readonly from: string;
  readonly to: string;
  readonly kind: WorldMapEdgeKind;
}

export interface RegionMap {
  /** Dossier hors git du prototype de la région, quand ce n'est pas le P10. */
  readonly sources?: string;
  /** Le nom de la région dans le prototype. */
  readonly name: string;
  readonly start: string;
  /** Le module écrit dans `packages/data/src/adventure/`, et sa constante. */
  readonly module: string;
  readonly constant: string;
  /** Cadre dans la zone Japon du prototype (pixels de zone). */
  readonly frame: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
  };
  /** Nom du prototype → clé de nom (`locations.*.json`). */
  readonly placeKeys: Readonly<Record<string, string>>;
  /** Taille de l'icône d'une ville : bourg, ville, grande ville, métropole. */
  readonly townSizes: Readonly<Record<string, TownSize>>;
  /** Lieux d'une autre région du prototype que celle-ci garde aussi. */
  readonly sharedPlaces?: ReadonlySet<string>;
  /** Lieux du prototype retirés de la carte. */
  readonly removedPlaces: ReadonlySet<string>;
  /**
   * Lieux déplacés, en pixels de carte. `from` relie le lieu à une autre étape que celle du prototype, par un
   * accès à pied sauf `kind`.
   */
  readonly movedPlaces: Readonly<
    Record<
      string,
      { readonly x: number; readonly y: number; readonly from?: string; readonly kind?: "surf" }
    >
  >;
  /**
   * Coudes des tracés qui ne sont pas alignés sur les axes : la carte n'a que des segments horizontaux ou
   * verticaux (retour de recette du 2026-12-01). Clé `from>to`. Un accès part le long de sa route (caché sous
   * elle) puis tourne vers le lieu ; le Surf vers un lieu part par le côté libre de la ville.
   */
  readonly elbows: Readonly<Record<string, readonly (readonly [Coordinate, Coordinate])[]>>;
  /** Liaisons dessinées en pont, en plus de celles du prototype. */
  readonly bridges: ReadonlySet<string>;
  /** Un pont qui ne porte qu'une partie de sa route : ses deux bouts, au-dessus de l'eau. */
  readonly bridgeDecks?: Readonly<Record<string, readonly [Point, Point]>>;
  /** Sur une liaison d'eau, les chemins à pied entre un lieu et son rivage : leurs deux bouts. */
  readonly landings?: Readonly<Record<string, readonly (readonly [Point, Point])[]>>;
  /** Liaisons à pied du prototype qui passent en fait l'eau. */
  readonly surfLinks?: ReadonlySet<string>;
  /** Liaisons du prototype que le jeu n'a pas. */
  readonly removedLinks?: ReadonlySet<string>;
  readonly crossings: readonly Crossing[];
  /**
   * Pour une région dont le prototype ne numérote pas les étapes : route → étapes du prototype, dans l'ordre où
   * le jeu la fait suivre. Une étape absente disparaît, et seules les routes à pied du prototype restent : les
   * accès aux lieux et la mer viennent de `addedLinks`.
   */
  readonly stepsOfRoute?: Readonly<Record<number, readonly number[]>>;
  readonly movedSteps?: Readonly<Record<string, Point>>;
  /** Étapes en mer que le prototype dit à terre. */
  readonly waterSteps?: ReadonlySet<string>;
  readonly addedSites?: readonly AddedSite[];
  readonly addedSteps?: readonly AddedStep[];
  readonly addedLinks?: readonly AddedLink[];
}

const round = (value: number): number => Math.round(value * 10) / 10;

/** Les points de la zone Japon du prototype, ramenés en pixels de la carte dont voici le cadre. */
export function zonePoints(frame: { readonly x: number; readonly y: number }): {
  readonly at: (x: number, y: number) => Point;
  readonly placeAt: (x: number, y: number) => { x: number; y: number };
} {
  const at = (x: number, y: number): Point => [
    round((x - frame.x) * WORLD_MAP_SCALE),
    round((y - frame.y) * WORLD_MAP_SCALE),
  ];
  return {
    at,
    placeAt: (x, y) => {
      const [mapX, mapY] = at(x, y);
      return { x: mapX, y: mapY };
    },
  };
}

const link =
  (kind: WorldMapEdgeKind) =>
  (from: string, to: string): AddedLink => ({ from, to, kind });

export const road = link(WorldMapEdgeKind.Road);
export const access = link(WorldMapEdgeKind.Access);
export const surf = link(WorldMapEdgeKind.Surf);
export const tunnel = link(WorldMapEdgeKind.Tunnel);

/** Les étapes d'une route, dans l'ordre où le jeu la fait suivre ; `prefix` : la région, dont les numéros repartent de 1. */
export const routeSteps =
  (prefix: string) =>
  (number: number, points: readonly Point[], water?: true): AddedStep[] =>
    points.map((point, index) => ({
      id: `${prefix}-route-${number}-${index + 1}`,
      route: number,
      at: point,
      ...(water ? { water } : {}),
    }));

/** Les étapes d'une zone nommée, `route` ne servant qu'à les réunir. */
export const areaSteps = (
  area: string,
  route: number,
  points: readonly Point[],
  water?: true,
): AddedStep[] =>
  points.map((point, index) => ({
    id: `${area}-${index + 1}`,
    route,
    area,
    at: point,
    ...(water ? { water } : {}),
  }));

/** Ces étapes reliées l'une après l'autre. */
export const chain = (
  kind: (from: string, to: string) => AddedLink,
  ...ids: readonly string[]
): AddedLink[] => ids.slice(1).map((id, index) => kind(ids[index] ?? id, id));
