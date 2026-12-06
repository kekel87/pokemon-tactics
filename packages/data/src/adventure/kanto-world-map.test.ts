import {
  findNeighbourInDirection,
  findWorldMapPath,
  isSiteStep,
  PlaceStyle,
  type WorldMap,
  WorldMapEdgeKind,
  WorldMapGraph,
  WorldMapNodeKind,
  WorldMapUnlock,
} from "@pokemon-tactic/core";
import { describe, expect, it } from "vitest";
import locationsEn from "../i18n/locations.en.json";
import locationsEs from "../i18n/locations.es.json";
import locationsFr from "../i18n/locations.fr.json";
import { kantoMap } from "./kanto-map";

const kantoWorldMap: WorldMap = kantoMap;
const ALL = new Set([WorldMapUnlock.Start, WorldMapUnlock.Surf]);
const ON_FOOT = new Set([WorldMapUnlock.Start]);
const graph = new WorldMapGraph(kantoWorldMap);
/** Salles des lieux qu'on traverse, entrées comprises (plan 254). */
const CROSSING_FLOORS: Record<string, number> = {
  "viridian-forest": 3,
  "mt-moon": 3,
  "rock-tunnel": 3,
  "victory-road": 3,
  "seafoam-islands": 5,
  "digletts-cave": 4,
};
const DIRECTIONS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
] as const;

describe("kantoWorldMap", () => {
  it("keeps the Kanto nodes and links of the P10 prototype, without the Underground Path, crossings split in steps", () => {
    expect(kantoWorldMap.nodes).toHaveLength(109);
    expect(kantoWorldMap.edges).toHaveLength(113);
  });

  it("splits each place crossed into its rooms, entrances included, one per floor (Diglett's Cave, Rock Tunnel and Viridian Forest by design)", () => {
    const floors: Record<string, number> = {};
    for (const node of kantoWorldMap.nodes.filter(isSiteStep)) {
      expect(node.floors, node.id).toBe(CROSSING_FLOORS[node.name]);
      floors[node.name] = (floors[node.name] ?? 0) + 1;
    }
    expect(floors).toEqual(CROSSING_FLOORS);
  });

  it("crosses Mt. Moon floor by floor, between its two entrances, from Pallet Town to Cerulean City", () => {
    const path =
      findWorldMapPath(graph, "pallet-town", "cerulean-city", ALL)?.map((step) => step.to) ?? [];
    const cave = path.filter((id) => id.startsWith("mt-moon"));
    expect(cave).toEqual(["mt-moon-west", "mt-moon-2", "mt-moon-east"]);
  });

  it("goes underground between the entrances of every cave", () => {
    for (const edge of kantoWorldMap.edges) {
      const ends = [graph.node(edge.from), graph.node(edge.to)];
      const inCave = ends.every((node) => isSiteStep(node) && node.style === PlaceStyle.Cave);
      if (inCave) {
        expect(edge.kind, `${edge.from} → ${edge.to}`).toBe(WorldMapEdgeKind.Tunnel);
      }
    }
  });

  it("starts in Pallet Town", () => {
    expect(kantoWorldMap.start).toBe("pallet-town");
  });

  it("goes from Pewter City to Pallet Town through Viridian Forest, entrance to entrance", () => {
    const path =
      findWorldMapPath(graph, "pewter-city", "pallet-town", ALL)?.map((step) => step.to) ?? [];
    expect(path.filter((id) => id.startsWith("viridian-forest"))).toEqual([
      "viridian-forest-north",
      "viridian-forest-2",
      "viridian-forest-south",
    ]);
  });

  it("reaches Cinnabar Island by surfing Route 21, and not at all on foot", () => {
    const path = findWorldMapPath(graph, "pallet-town", "cinnabar-island", ALL) ?? [];
    expect(path.some((step) => step.edge.kind === WorldMapEdgeKind.Surf)).toBe(true);
    expect(path.map((step) => step.to)).toContain("route-21-1");
    expect(findWorldMapPath(graph, "pallet-town", "cinnabar-island", ON_FOOT)).toBeNull();
  });

  it("reaches Cerulean Cave by surfing across the lake before its entrance, and not at all on foot", () => {
    const path = findWorldMapPath(graph, "pallet-town", "cerulean-cave", ALL) ?? [];
    expect(path.at(-1)?.edge.kind).toBe(WorldMapEdgeKind.Surf);
    expect(path.at(-1)?.edge.unlock).toBe(WorldMapUnlock.Surf);
    expect(findWorldMapPath(graph, "pallet-town", "cerulean-cave", ON_FOOT)).toBeNull();
  });

  it("marks every sea link as needing Surf", () => {
    for (const edge of kantoWorldMap.edges) {
      const sea = edge.kind === WorldMapEdgeKind.Surf;
      expect(edge.unlock).toBe(sea ? WorldMapUnlock.Surf : WorldMapUnlock.Start);
    }
  });

  it("draws every link with horizontal and vertical segments only", () => {
    const oblique = kantoWorldMap.edges.flatMap((edge) =>
      edge.points.flatMap((point, index) => {
        const next = edge.points[index + 1];
        return next && point[0] !== next[0] && point[1] !== next[1]
          ? [`${edge.from} → ${edge.to}`]
          : [];
      }),
    );
    expect(oblique).toEqual([]);
  });

  it("measures every link along its drawn path", () => {
    for (const edge of kantoWorldMap.edges) {
      const drawn = edge.points.reduce((sum, point, index) => {
        const previous = edge.points[index - 1];
        return previous ? sum + Math.hypot(point[0] - previous[0], point[1] - previous[1]) : sum;
      }, 0);
      expect(edge.length, `${edge.from} → ${edge.to}`).toBeCloseTo(drawn, 0);
    }
  });

  it("reaches every node from Pallet Town", () => {
    const unreachable = kantoWorldMap.nodes
      .filter((node) => findWorldMapPath(graph, kantoWorldMap.start, node.id, ALL) === null)
      .map((node) => node.id);
    expect(unreachable).toEqual([]);
  });

  it("reaches every node with the cursor, jumping from neighbour to neighbour", () => {
    const seen = new Set([kantoWorldMap.start]);
    const queue = [kantoWorldMap.start];
    for (let id = queue.shift(); id !== undefined; id = queue.shift()) {
      for (const [dx, dy] of DIRECTIONS) {
        const next = findNeighbourInDirection(graph, id, dx, dy);
        if (next && !seen.has(next)) {
          seen.add(next);
          queue.push(next);
        }
      }
    }
    expect(kantoWorldMap.nodes.filter((node) => !seen.has(node.id)).map((node) => node.id)).toEqual(
      [],
    );
  });

  it("names every town, place and place crossed in French, English and Spanish", () => {
    const languages: Record<string, string>[] = [locationsFr, locationsEn, locationsEs];
    for (const node of kantoWorldMap.nodes) {
      if (node.kind === WorldMapNodeKind.Step && !isSiteStep(node)) {
        continue;
      }
      for (const names of languages) {
        expect(names[node.name], node.name).toBeTruthy();
      }
    }
  });
});
