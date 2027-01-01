import { WorldMapEdgeKind } from "@pokemon-tactic/core";
import { AdventureRegionId } from "@pokemon-tactic/data";
import { type NeighbourNode, smoothed, type ZoneLink } from "./zone-map";

const COUMARINE: NeighbourNode = { region: AdventureRegionId.Kalos, id: "coumarine-city" };

/**
 * Trois ports des jeux reliés par bateau : Skifford, Port Tempères et Porto Marinada. Le TMV d'Illumis, qui ne va
 * qu'à Batisques dans les jeux, pousse jusqu'à Levalendura en passant les Pyrénées.
 */
export const EUROPE_LINKS: readonly ZoneLink[] = [
  {
    from: { region: AdventureRegionId.Galar, id: "hulbury" },
    to: COUMARINE,
    kind: WorldMapEdgeKind.Ferry,
    points: smoothed([
      [2200, 1660],
      [2280, 1660],
      [2312, 1692],
      [2320, 2500],
      [2364, 3036],
      [2372, 3108],
      [2394, 3132],
    ]),
  },
  {
    from: COUMARINE,
    to: { region: AdventureRegionId.Paldea, id: "porto-marinada" },
    kind: WorldMapEdgeKind.Ferry,
    points: smoothed([
      [2394, 3132],
      [2364, 2988],
      [2252, 2892],
      [1892, 2892],
      [1452, 3332],
      [1452, 3996],
      [796, 4652],
      [796, 4716],
      [716, 4812],
      [716, 5308],
      [692, 5332],
      [692, 5388],
      [724, 5420],
      [824, 5418],
    ]),
  },
  {
    from: { region: AdventureRegionId.Kalos, id: "lumiose-city" },
    to: { region: AdventureRegionId.Paldea, id: "levincia" },
    kind: WorldMapEdgeKind.Train,
    points: smoothed([
      [2768, 3220],
      [2640, 3420],
      [2640, 3900],
      [2420, 4300],
      [2230, 4560],
      [2200, 4800],
      [2340, 5050],
      [2540, 5300],
      [2514, 5576],
    ]),
  },
];
