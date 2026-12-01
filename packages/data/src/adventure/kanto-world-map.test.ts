import {
  findNeighbourInDirection,
  findWorldMapPath,
  WorldMapEdgeKind,
  WorldMapGraph,
  WorldMapNodeKind,
  WorldMapUnlock,
} from "@pokemon-tactic/core";
import { describe, expect, it } from "vitest";
import locationsEn from "../i18n/locations.en.json";
import locationsEs from "../i18n/locations.es.json";
import locationsFr from "../i18n/locations.fr.json";
import { kantoMap as kantoWorldMap } from "./kanto-map";

const ALL = new Set([WorldMapUnlock.Start, WorldMapUnlock.Surf]);
const ON_FOOT = new Set([WorldMapUnlock.Start]);
const graph = new WorldMapGraph(kantoWorldMap);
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
  it("keeps the 97 Kanto nodes and 101 links of the P10 prototype, without the Underground Path", () => {
    expect(kantoWorldMap.nodes).toHaveLength(97);
    expect(kantoWorldMap.edges).toHaveLength(101);
  });

  it("starts in Pallet Town", () => {
    expect(kantoWorldMap.start).toBe("pallet-town");
  });

  it("goes from Pallet Town to Pewter City through Viridian Forest", () => {
    const path = findWorldMapPath(graph, "pallet-town", "pewter-city", ALL)?.map((step) => step.to);
    expect(path).toContain("viridian-forest");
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

  it("names every town and place in French, English and Spanish", () => {
    const languages: Record<string, string>[] = [locationsFr, locationsEn, locationsEs];
    for (const node of kantoWorldMap.nodes) {
      if (node.kind === WorldMapNodeKind.Step) {
        continue;
      }
      for (const names of languages) {
        expect(names[node.name], node.name).toBeTruthy();
      }
    }
  });
});
