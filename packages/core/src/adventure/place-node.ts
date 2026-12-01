import type { PlaceStyle } from "./place-style";
import type { WorldMapNodeKind } from "./world-map-node-kind";

export interface PlaceNode {
  readonly id: string;
  readonly kind: typeof WorldMapNodeKind.Place;
  readonly x: number;
  readonly y: number;
  /** Clé du nom du lieu (`locations.*.json`), partagée par les entrées d'un même lieu. */
  readonly name: string;
  readonly style: PlaceStyle;
}
