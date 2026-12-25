import type { WorldMapEdgeKind } from "./world-map-edge-kind";
import type { WorldMapPoint } from "./world-map-point";
import type { WorldMapUnlock } from "./world-map-unlock";

/** Une liaison entre deux nœuds, parcourable dans les deux sens. */
export interface WorldMapEdge {
  readonly from: string;
  readonly to: string;
  readonly kind: WorldMapEdgeKind;
  readonly unlock: WorldMapUnlock;
  /** Longueur du tracé, en pixels de la carte. */
  readonly length: number;
  /** Tracé de `from` à `to`, extrémités comprises. */
  readonly points: readonly WorldMapPoint[];
  /** Pont : la route passe au-dessus de l'eau (Routes 17 et 18). */
  readonly bridge?: boolean;
  /** La partie du tracé que porte le pont ; sans elle, tout le tracé. */
  readonly deck?: readonly WorldMapPoint[];
  /** Sur une liaison d'eau, la partie du tracé qui se fait à pied, de la ville au rivage. */
  readonly landing?: readonly WorldMapPoint[];
}
