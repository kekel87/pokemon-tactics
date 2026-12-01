import type { WorldMapEdge } from "./world-map-edge";
import type { WorldMapPoint } from "./world-map-point";

/** Une liaison parcourue dans un sens : vers `to`, le long de `points` déjà orientés. */
export interface WorldMapStep {
  readonly edge: WorldMapEdge;
  readonly to: string;
  readonly points: readonly WorldMapPoint[];
}
