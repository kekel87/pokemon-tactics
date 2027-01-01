/** What the map viewer and its development server (`map-workshop-plugin.ts`) say to each other. */

export const WORKSHOP_URL = "/map-workshop";
/** Sent to the page when a map or an object was drawn again. */
export const MAPS_CHANGED_EVENT = "map-workshop:changed";

export type Looks = "north" | "east" | "south" | "west";

/** The card of a map drawn by code; the map itself is at `/map-workshop/maps/<id>.json`. */
export interface WorkshopMap {
  readonly id: string;
  readonly name: string;
  readonly region?: string;
  readonly place: string;
  readonly intent: string;
  /** The map of the game it would take the place of. */
  readonly replaces?: string;
  /** Already in the game. */
  readonly isShipped: boolean;
  readonly cast: readonly (readonly [
    pokemon: string,
    x: number,
    y: number,
    team: number,
    looks: Looks,
  ])[];
  /** Why it cannot be drawn, if so. */
  readonly fault: string | null;
}

export interface MapRemark {
  readonly text: string;
  readonly updatedAt: string;
}

export type MapRemarks = Readonly<Record<string, MapRemark>>;
