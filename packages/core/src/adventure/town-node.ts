import type { TownSize } from "./town-size";
import type { WorldMapNodeKind } from "./world-map-node-kind";

export interface TownNode {
  readonly id: string;
  readonly kind: typeof WorldMapNodeKind.Town;
  readonly x: number;
  readonly y: number;
  /** Clé du nom du lieu (`locations.*.json`). */
  readonly name: string;
  readonly size: TownSize;
}
