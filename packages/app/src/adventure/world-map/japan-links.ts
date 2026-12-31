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

/**
 * Le Train Magnétique et l'Aquaria viennent des jeux ; les bateaux de Poivressel et de Joliberges, deux ports, relient
 * Hoenn et Sinnoh. Les routes de Kanto et de Johto, elles, se touchent déjà à la Route Victoire.
 */
export const JAPAN_LINKS: readonly JapanLink[] = [
  {
    from: { region: AdventureRegionId.Kanto, id: "saffron-city" },
    to: { region: AdventureRegionId.Johto, id: "goldenrod-city" },
    kind: WorldMapEdgeKind.Train,
    points: [
      [3673, 3663],
      [3631, 3633],
      [3515, 3620],
      [3000, 3649],
      [2692, 3822],
      [2155, 4000],
      [2032, 4064],
    ],
  },
  {
    from: OLIVINE,
    to: { region: AdventureRegionId.Kanto, id: "vermilion-city" },
    kind: WorldMapEdgeKind.Ferry,
    points: [
      [1925, 3851],
      [1905, 4265],
      [1975, 4345],
      [2005, 4535],
      [2175, 4705],
      [2645, 4705],
      [3125, 4225],
      [3215, 4085],
      [3365, 3935],
      [3405, 3905],
      [3485, 3905],
      [3595, 3795],
      [3645, 3795],
      [3673, 3826],
    ],
  },
  {
    from: OLIVINE,
    to: { region: AdventureRegionId.Hoenn, id: "slateport-city" },
    kind: WorldMapEdgeKind.Ferry,
    points: [
      [1925, 3851],
      [1905, 4265],
      [1965, 4325],
      [1995, 4425],
      [1995, 4855],
      [1255, 5595],
      [1075, 5595],
      [985, 5515],
      [925, 5505],
      [855, 5435],
      [855, 5315],
      [705, 5165],
      [705, 4965],
      [755, 4915],
      [755, 4875],
      [709, 4834],
    ],
  },
  {
    from: OLIVINE,
    to: { region: AdventureRegionId.Sinnoh, id: "canalave-city" },
    kind: WorldMapEdgeKind.Ferry,
    points: [
      [1925, 3851],
      [1885, 3915],
      [1795, 3915],
      [1755, 3865],
      [1755, 3745],
      [1675, 3655],
      [1695, 3225],
      [3805, 1115],
      [3872, 1115],
    ],
  },
];
