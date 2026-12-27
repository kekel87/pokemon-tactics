import { type CustomMap, checkCustomMap, columnAt, createFlatMap } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { lostToResize, resizeMap } from "./map-resize";

const STILL = { north: 0, east: 0, south: 0, west: 0 };

/** 6×5: a rock pile in the west corner, a boulder on the south-east one, a start on each side. */
const MAP: CustomMap = (() => {
  const flat = createFlatMap({ id: "essai", name: "Essai", width: 6, height: 5, blockId: "grass" });
  const columns = [...flat.columns];
  columns[0] = ["rock", "rock"];
  return {
    ...flat,
    columns,
    decorations: [{ kind: "rock_2x2", x: 4, y: 4 }],
    spawns: { 2: [[{ x: 0, y: 2 }], [{ x: 3, y: 2 }]] },
  };
})();

describe("resizing a map", () => {
  it("shifts everything when rows come before it", () => {
    const next = resizeMap(MAP, { ...STILL, north: 1, west: 2 }, "sand");
    expect(next).toMatchObject({
      width: 8,
      height: 6,
      decorations: [{ kind: "rock_2x2", x: 6, y: 5 }],
      spawns: { 2: [[{ x: 2, y: 3 }], [{ x: 5, y: 3 }]] },
    });
    expect(next && columnAt(next, 2, 1)).toEqual(["rock", "rock"]);
    expect(next && columnAt(next, 0, 0)).toEqual(["sand"]);
    expect(next?.columns).toHaveLength(48);
    expect(next && checkCustomMap(next).errors.map(({ code }) => code)).toEqual(
      checkCustomMap(MAP).errors.map(({ code }) => code),
    );
  });

  it("leaves everything in place when rows come after it", () => {
    const next = resizeMap(MAP, { ...STILL, south: 2, east: 1 }, "sand");
    expect(next).toMatchObject({ width: 7, height: 7, decorations: MAP.decorations });
    expect(next?.spawns).toEqual(MAP.spawns);
    expect(next && columnAt(next, 0, 0)).toEqual(["rock", "rock"]);
  });

  it("carries the edge on when asked to, never an edge that goes", () => {
    const wider = resizeMap(MAP, { ...STILL, west: 1 }, null);
    expect(wider && columnAt(wider, 0, 0)).toEqual(["rock", "rock"]);
    const slid = resizeMap(MAP, { ...STILL, west: -1, north: 1 }, null);
    expect(slid && columnAt(slid, 0, 0)).toEqual(["grass"]);
  });

  it("leaves no cell without ground when more rows go than the map had", () => {
    for (const change of [
      { ...STILL, west: 10, east: -8 },
      { ...STILL, west: -8, east: 10 },
      { ...STILL, north: 10, south: -8 },
    ]) {
      const next = resizeMap(MAP, change, null);
      expect(next?.columns.filter((column) => column.length === 0)).toEqual([]);
    }
  });

  it("takes away what stood on the rows removed, and says it", () => {
    const change = { ...STILL, west: -1, south: -1 };
    expect(lostToResize(MAP, change)).toEqual({ cells: 10, decorations: 1, spawns: 1 });
    expect(resizeMap(MAP, change, null)).toMatchObject({
      width: 5,
      height: 4,
      decorations: [],
      spawns: { 2: [[], [{ x: 2, y: 2 }]] },
    });
  });

  it("drops a format left without a cell", () => {
    const next = resizeMap(
      { ...MAP, spawns: { 2: [[{ x: 0, y: 0 }], []] } },
      { ...STILL, west: -1 },
      null,
    );
    expect(next?.spawns).toEqual({});
  });

  it("keeps to the sizes of a new map", () => {
    expect(resizeMap(MAP, { ...STILL, north: -2 }, null)).toBeNull();
    expect(resizeMap(MAP, { ...STILL, east: 27 }, null)).toBeNull();
    expect(resizeMap(MAP, STILL, null)).toBeNull();
    expect(resizeMap(MAP, { ...STILL, north: -2, south: 2 }, null)?.height).toBe(5);
  });
});
