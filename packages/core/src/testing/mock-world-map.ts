import { PlaceStyle } from "../adventure/place-style";
import { TownSize } from "../adventure/town-size";
import type { WorldMap } from "../adventure/world-map";
import { WorldMapEdgeKind } from "../adventure/world-map-edge-kind";
import { WorldMapNodeKind } from "../adventure/world-map-node-kind";
import { WorldMapUnlock } from "../adventure/world-map-unlock";

export abstract class MockWorldMap {
  /**
   * Petite carte d'essai :
   *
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
    frame: { width: 200, height: 250 },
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
    ],
    trees: [[10, 10, 0, 1]],
  };
}
