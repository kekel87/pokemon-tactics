import { describe, expect, it } from "vitest";
import { MockWorldMap } from "../testing/mock-world-map";
import { findNeighbourInDirection } from "./find-neighbour-in-direction";
import { findWorldMapPath } from "./find-world-map-path";
import { WorldMapGraph } from "./world-map-graph";
import { WorldMapUnlock } from "./world-map-unlock";

const ALL = new Set([WorldMapUnlock.Start, WorldMapUnlock.Surf]);
const ON_FOOT = new Set([WorldMapUnlock.Start]);

function route(path: ReturnType<typeof findWorldMapPath>): string[] | null {
  return path?.map((step) => step.to) ?? null;
}

describe("WorldMapGraph", () => {
  const graph = new WorldMapGraph(MockWorldMap.base);

  it("lists each link from both ends, with points oriented from the node", () => {
    const fromNorth = graph.neighbours("north").find((step) => step.to === "home");
    expect(fromNorth?.points).toEqual([
      [0, 50],
      [0, 100],
    ]);
    expect(graph.neighbours("home").map((step) => step.to)).toEqual(["north", "east", "island"]);
  });

  it("puts underground every room of a cave, entrances included, not a route step", () => {
    expect(graph.isUnderground("cave-2")).toBe(true);
    expect(graph.isUnderground("cave-south")).toBe(true);
    expect(graph.isUnderground("north")).toBe(false);
  });

  it("throws on an unknown node", () => {
    expect(() => graph.node("nowhere")).toThrow("Unknown world map node: nowhere");
  });
});

describe("findWorldMapPath", () => {
  const graph = new WorldMapGraph(MockWorldMap.base);

  it("is empty when already there", () => {
    expect(findWorldMapPath(graph, "home", "home", ALL)).toEqual([]);
  });

  it("follows the road through a place on the way", () => {
    expect(route(findWorldMapPath(graph, "home", "far-north", ALL))).toEqual([
      "north",
      "forest",
      "far-north",
    ]);
  });

  it("crosses a cave from one entrance to the other, floor by floor", () => {
    expect(route(findWorldMapPath(graph, "far-north", "peak", ON_FOOT))).toEqual([
      "cave-south",
      "cave-2",
      "cave-3",
      "cave-north",
      "peak",
    ]);
  });

  it("takes the sea when it is shorter and surfing is open", () => {
    expect(route(findWorldMapPath(graph, "home", "bay", ALL))).toEqual(["island", "bay"]);
  });

  it("walks around when surfing is closed", () => {
    expect(route(findWorldMapPath(graph, "home", "bay", ON_FOOT))).toEqual(["east", "bay"]);
  });

  it("walks around a passage the story keeps closed, and finds nothing when it is the only way", () => {
    const closed = (blocked: string) => (from: string, to: string) => `${from}>${to}` !== blocked;
    expect(route(findWorldMapPath(graph, "home", "bay", ALL, closed("home>island")))).toEqual([
      "east",
      "bay",
    ]);
    expect(findWorldMapPath(graph, "home", "north", ALL, closed("home>north"))).toBeNull();
  });

  it("is null when the target is only reachable by a closed link", () => {
    expect(findWorldMapPath(graph, "home", "island", ON_FOOT)).toBeNull();
  });
});

describe("findNeighbourInDirection", () => {
  const graph = new WorldMapGraph(MockWorldMap.base);

  it("jumps to the neighbour closest in angle to the pushed direction", () => {
    expect(findNeighbourInDirection(graph, "home", 0, -1)).toBe("north");
    expect(findNeighbourInDirection(graph, "home", 1, 0)).toBe("east");
    expect(findNeighbourInDirection(graph, "home", 0, 1)).toBe("island");
  });

  it("accepts a push up to 45 degrees off", () => {
    expect(findNeighbourInDirection(graph, "home", 1, -0.9)).toBe("east");
  });

  it("ignores a neighbour 46 degrees off the push", () => {
    const angle = (46 * Math.PI) / 180;
    expect(findNeighbourInDirection(graph, "east", -Math.cos(angle), -Math.sin(angle))).toBeNull();
  });

  it("stays put when no neighbour lies in the cone or nothing is pushed", () => {
    expect(findNeighbourInDirection(graph, "home", -1, 0)).toBeNull();
    expect(findNeighbourInDirection(graph, "home", 0, 0)).toBeNull();
  });
});
