import { WorldMapEdgeKind, type WorldMapPoint } from "@pokemon-tactic/core";
import { AdventureRegionId } from "@pokemon-tactic/data";
import type { NeighbourNode } from "./japan-map";

/** Une ligne d'une région à l'autre, en pixels de la carte du Japon. */
export interface JapanLink {
  readonly from: NeighbourNode;
  readonly to: NeighbourNode;
  readonly kind: WorldMapEdgeKind;
  readonly points: readonly WorldMapPoint[];
}

const OLIVINE: NeighbourNode = { region: AdventureRegionId.Johto, id: "olivine-city" };
const VERMILION: NeighbourNode = { region: AdventureRegionId.Kanto, id: "vermilion-city" };

/** Deux lignes qui passent au même endroit se superposent : elles partagent ces points. */
const OUT_OF_OLIVINE: readonly WorldMapPoint[] = [
  [1925, 3851],
  [1900, 3876],
  [1900, 3948],
  [1972, 4020],
  [1988, 4084],
  [1892, 4188],
  [1892, 4244],
  [1980, 4356],
  [2012, 4524],
  [2132, 4644],
];
const INTO_VERMILION: readonly WorldMapPoint[] = [
  [3388, 4004],
  [3572, 3820],
  [3673, 3826],
];

const CORNER_CUTS = 4;

/** Arrondit un tracé : chaque angle est coupé, plusieurs fois ; les deux bouts ne bougent pas. */
function smoothed(points: readonly WorldMapPoint[]): readonly WorldMapPoint[] {
  let line = points;
  for (let round = 0; round < CORNER_CUTS; round++) {
    line = line.flatMap(([x, y], index): WorldMapPoint[] => {
      const next = line[index + 1];
      if (next === undefined) {
        return [[x, y]];
      }
      const at = (share: number): WorldMapPoint => [
        x + (next[0] - x) * share,
        y + (next[1] - y) * share,
      ];
      return index === 0 ? [[x, y], at(0.75)] : [at(0.25), at(0.75)];
    });
  }
  return line;
}

/**
 * Le Train Magnétique et l'Aquaria viennent des jeux ; les bateaux de Poivressel et de Rivamar, deux ports, relient
 * Hoenn et Sinnoh. Celui de Sinnoh part de Carmin : d'Oliville, aucune mer ne mène au nord. Les routes de Kanto et de
 * Johto, elles, se touchent déjà à la Route Victoire.
 */
export const JAPAN_LINKS: readonly JapanLink[] = [
  {
    from: { region: AdventureRegionId.Kanto, id: "saffron-city" },
    to: { region: AdventureRegionId.Johto, id: "goldenrod-city" },
    kind: WorldMapEdgeKind.Train,
    points: smoothed([
      [3673, 3663],
      [3515, 3620],
      [3000, 3649],
      [2692, 3822],
      [2155, 4000],
      [2032, 4064],
    ]),
  },
  {
    from: OLIVINE,
    to: VERMILION,
    kind: WorldMapEdgeKind.Ferry,
    points: smoothed([
      ...OUT_OF_OLIVINE,
      [2212, 4700],
      [2636, 4700],
      [3180, 4156],
      [3220, 4068],
      [3268, 4020],
      ...INTO_VERMILION,
    ]),
  },
  {
    from: OLIVINE,
    to: { region: AdventureRegionId.Hoenn, id: "slateport-city" },
    kind: WorldMapEdgeKind.Ferry,
    points: smoothed([
      ...OUT_OF_OLIVINE,
      [1236, 5540],
      [1140, 5604],
      [1084, 5604],
      [988, 5516],
      [916, 5500],
      [852, 5444],
      [860, 5308],
      [692, 5044],
      [692, 4980],
      [764, 4908],
      [764, 4884],
      [709, 4834],
    ]),
  },
  {
    from: { region: AdventureRegionId.Sinnoh, id: "sunyshore-city" },
    to: VERMILION,
    kind: WorldMapEdgeKind.Ferry,
    points: smoothed([
      [5151, 1165],
      [5148, 1132],
      [5188, 1092],
      [5228, 1092],
      [5292, 1156],
      [5292, 1212],
      [4532, 1972],
      [4516, 2148],
      [4404, 2268],
      [4396, 2396],
      [4284, 2508],
      [4284, 2948],
      [4244, 2996],
      [4244, 3644],
      [4084, 3804],
      [4084, 3868],
      [3828, 4132],
      [3580, 4132],
      [3492, 4108],
      ...INTO_VERMILION,
    ]),
  },
];
