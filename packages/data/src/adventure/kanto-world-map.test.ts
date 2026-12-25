import {
  findWorldMapPath,
  isSiteStep,
  PlaceStyle,
  type WorldMap,
  WorldMapEdgeKind,
  WorldMapGraph,
  WorldMapUnlock,
} from "@pokemon-tactic/core";
import { describe, expect, it } from "vitest";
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

describe("kantoWorldMap", () => {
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
});
