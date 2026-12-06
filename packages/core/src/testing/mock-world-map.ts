import { PlaceStyle } from "../adventure/place-style";
import { TownSize } from "../adventure/town-size";
import type { WorldMap } from "../adventure/world-map";
import type { WorldMapEdge } from "../adventure/world-map-edge";
import { WorldMapEdgeKind } from "../adventure/world-map-edge-kind";
import type { WorldMapNode } from "../adventure/world-map-node";
import { WorldMapNodeKind } from "../adventure/world-map-node-kind";
import { WorldMapUnlock } from "../adventure/world-map-unlock";

/**
 * Une grotte qu'on traverse, au nord de `far-north` : quatre salles, l'entrée sud, deux en souterrain et l'entrée
 * nord, puis le village `peak`. Les liaisons suivent l'ordre des nœuds, à pied aux deux bouts.
 */
const CAVE_NODES: readonly WorldMapNode[] = [
  {
    id: "cave-south",
    kind: WorldMapNodeKind.Step,
    x: 0,
    y: -25,
    name: "cave",
    style: PlaceStyle.Cave,
    floor: 1,
    floors: 4,
    entrance: true,
  },
  {
    id: "cave-2",
    kind: WorldMapNodeKind.Step,
    x: 0,
    y: -50,
    name: "cave",
    style: PlaceStyle.Cave,
    floor: 2,
    floors: 4,
  },
  {
    id: "cave-3",
    kind: WorldMapNodeKind.Step,
    x: 0,
    y: -75,
    name: "cave",
    style: PlaceStyle.Cave,
    floor: 3,
    floors: 4,
  },
  {
    id: "cave-north",
    kind: WorldMapNodeKind.Step,
    x: 0,
    y: -100,
    name: "cave",
    style: PlaceStyle.Cave,
    floor: 4,
    floors: 4,
    entrance: true,
  },
  { id: "peak", kind: WorldMapNodeKind.Town, x: 0, y: -125, name: "peak", size: TownSize.Village },
];

const CAVE_EDGES: readonly WorldMapEdge[] = [
  {
    from: "far-north",
    to: "cave-south",
    kind: WorldMapEdgeKind.Road,
    unlock: WorldMapUnlock.Start,
    length: 25,
    points: [
      [0, 0],
      [0, -25],
    ],
  },
  {
    from: "cave-south",
    to: "cave-2",
    kind: WorldMapEdgeKind.Tunnel,
    unlock: WorldMapUnlock.Start,
    length: 25,
    points: [
      [0, -25],
      [0, -50],
    ],
  },
  {
    from: "cave-2",
    to: "cave-3",
    kind: WorldMapEdgeKind.Tunnel,
    unlock: WorldMapUnlock.Start,
    length: 25,
    points: [
      [0, -50],
      [0, -75],
    ],
  },
  {
    from: "cave-3",
    to: "cave-north",
    kind: WorldMapEdgeKind.Tunnel,
    unlock: WorldMapUnlock.Start,
    length: 25,
    points: [
      [0, -75],
      [0, -100],
    ],
  },
  {
    from: "cave-north",
    to: "peak",
    kind: WorldMapEdgeKind.Road,
    unlock: WorldMapUnlock.Start,
    length: 25,
    points: [
      [0, -100],
      [0, -125],
    ],
  },
];

export abstract class MockWorldMap {
  /**
   * Petite carte d'essai :
   *
   *     peak
   *       |
   *  cave-north        (grotte de quatre salles, entrées comprises ; deux en souterrain)
   *       :
   *    cave-3
   *       :
   *    cave-2
   *       :
   *  cave-south
   *       |
   *   far-north
   *       |
   *    forest
   *       |
   *     north
   *       |
   *     home ---- east
   *       :         |
   *    island ··· bay      (pointillés : Surf ; east → bay à pied, plus long)
   */
  static readonly base: WorldMap = {
    frame: { width: 200, height: 400 },
    start: "home",
    treeSpecies: ["pine"],
    nodes: [
      {
        id: "home",
        kind: WorldMapNodeKind.Town,
        x: 0,
        y: 100,
        name: "home",
        size: TownSize.Village,
      },
      { id: "north", kind: WorldMapNodeKind.Step, x: 0, y: 50, route: 1 },
      {
        id: "forest",
        kind: WorldMapNodeKind.Place,
        x: 0,
        y: 25,
        name: "forest",
        style: PlaceStyle.Forest,
      },
      { id: "far-north", kind: WorldMapNodeKind.Step, x: 0, y: 0, route: 2 },
      ...CAVE_NODES,
      { id: "east", kind: WorldMapNodeKind.Step, x: 100, y: 100, route: 3 },
      {
        id: "island",
        kind: WorldMapNodeKind.Town,
        x: 0,
        y: 200,
        name: "island",
        size: TownSize.Village,
      },
      { id: "bay", kind: WorldMapNodeKind.Step, x: 100, y: 200, route: 4, water: true },
    ],
    edges: [
      {
        from: "home",
        to: "north",
        kind: WorldMapEdgeKind.Road,
        unlock: WorldMapUnlock.Start,
        length: 50,
        points: [
          [0, 100],
          [0, 50],
        ],
      },
      {
        from: "north",
        to: "forest",
        kind: WorldMapEdgeKind.Road,
        unlock: WorldMapUnlock.Start,
        length: 25,
        points: [
          [0, 50],
          [0, 25],
        ],
      },
      {
        from: "forest",
        to: "far-north",
        kind: WorldMapEdgeKind.Road,
        unlock: WorldMapUnlock.Start,
        length: 25,
        points: [
          [0, 25],
          [0, 0],
        ],
      },
      {
        from: "home",
        to: "east",
        kind: WorldMapEdgeKind.Road,
        unlock: WorldMapUnlock.Start,
        length: 100,
        points: [
          [0, 100],
          [100, 100],
        ],
      },
      {
        from: "east",
        to: "bay",
        kind: WorldMapEdgeKind.Road,
        unlock: WorldMapUnlock.Start,
        length: 300,
        points: [
          [100, 100],
          [100, 200],
        ],
      },
      {
        from: "home",
        to: "island",
        kind: WorldMapEdgeKind.Surf,
        unlock: WorldMapUnlock.Surf,
        length: 100,
        points: [
          [0, 100],
          [0, 200],
        ],
      },
      {
        from: "island",
        to: "bay",
        kind: WorldMapEdgeKind.Surf,
        unlock: WorldMapUnlock.Surf,
        length: 100,
        points: [
          [0, 200],
          [100, 200],
        ],
      },
      ...CAVE_EDGES,
    ],
    trees: [[10, 10, 0, 1]],
  };
}
