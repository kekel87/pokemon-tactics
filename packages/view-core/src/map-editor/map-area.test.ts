import { createFlatMap } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { type AreaShape, areaCells, cellAtLevel, decorationAt, groundLevel } from "./map-area";

/** The zone as drawn, a line per row. */
function drawn(width: number, depth: number, shape: AreaShape): string[] {
  const cells = new Set(
    areaCells({ x: 0, y: 0 }, { x: width - 1, y: depth - 1 }, shape).map(({ x, y }) => `${x},${y}`),
  );
  return Array.from({ length: depth }, (_, y) =>
    Array.from({ length: width }, (_, x) => (cells.has(`${x},${y}`) ? "#" : ".")).join(""),
  );
}

describe("zones", () => {
  it("fills from one corner to the other, whichever way it is drawn", () => {
    const forward = areaCells({ x: 1, y: 2 }, { x: 3, y: 5 }, "square");
    expect(forward).toHaveLength(12);
    expect(areaCells({ x: 3, y: 5 }, { x: 1, y: 2 }, "square")).toEqual(forward);
  });

  it("rounds the corners off", () => {
    expect(drawn(3, 3, "round")).toEqual([".#.", "###", ".#."]);
    expect(drawn(5, 5, "round")).toEqual([".###.", "#####", "#####", "#####", ".###."]);
    expect(drawn(6, 4, "round")).toEqual([".####.", "######", "######", ".####."]);
  });

  it("leaves no gap in a line", () => {
    expect(drawn(32, 1, "round")).toEqual(["#".repeat(32)]);
  });

  it("counts a pond as a step below its banks", () => {
    const flat = createFlatMap({ id: "a", name: "A", width: 2, height: 1, blockId: "grass" });
    const map = { ...flat, columns: [["grass"], ["water"]] };
    expect([groundLevel(map, { x: 0, y: 0 }), groundLevel(map, { x: 1, y: 0 })]).toEqual([1, 0]);
  });

  it("finds a boulder from any of its cells", () => {
    const flat = createFlatMap({ id: "a", name: "A", width: 4, height: 4, blockId: "grass" });
    const boulder = { kind: "rock_2x2", x: 1, y: 2 } as const;
    const map = { ...flat, decorations: [boulder] };
    expect(decorationAt(map, { x: 2, y: 1 })).toBe(boulder);
    expect(decorationAt(map, { x: 3, y: 2 })).toBeUndefined();
  });

  it("follows the pointer over the edge of the map", () => {
    const ray = { origin: { x: 5, y: 5, up: 11 }, direction: { x: -1, y: 0, up: -1 } };
    expect(cellAtLevel(ray, 1)).toEqual({ x: -5, y: 5 });
  });
});
