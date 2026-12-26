import { describe, expect, it } from "vitest";
import { cutOnTiles } from "./babylon-laid-pictures";

/** A row of three tiles, the last one a step lower. */
const TILES = [
  { x: 0, y: 1, z: 0 },
  { x: 1, y: 1, z: 0 },
  { x: 2, y: 0.5, z: 0 },
];

describe("cutOnTiles", () => {
  it("lays each part of a picture at the height of its own tile", () => {
    const pieces = cutOnTiles({ x: 1, y: 1, z: 0 }, 1, TILES);
    expect(pieces.map(({ y }) => y)).toEqual([1, 1, 0.5]);
    expect(pieces.map(({ across }) => across)).toEqual([
      [0, 0.25],
      [0.25, 0.75],
      [0.75, 1],
    ]);
  });

  it("shows nothing beyond the edge of the map", () => {
    const pieces = cutOnTiles({ x: 0, y: 1, z: 0 }, 1.5, TILES);
    expect(Math.min(...pieces.map(({ x }) => x[0]))).toBe(-0.5);
    expect(pieces.map(({ along }) => along)).toEqual(
      pieces.map(() => [expect.closeTo(1 / 3), expect.closeTo(2 / 3)]),
    );
  });

  it("skips the tiles it does not reach", () => {
    expect(cutOnTiles({ x: 0, y: 1, z: 0 }, 0.4, TILES)).toHaveLength(1);
  });
});
