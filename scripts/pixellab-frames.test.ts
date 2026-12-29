import { describe, expect, it } from "vitest";
import {
  boundsOf,
  breatheOut,
  createPicture,
  drawOn,
  foreignColourShare,
  headWidth,
  mirror,
  type Picture,
} from "./pixellab-frames.js";

const COLOURS: Readonly<Record<string, readonly number[]>> = {
  r: [200, 0, 0, 255],
  b: [0, 0, 200, 255],
};

function draw(rows: readonly string[]): Picture {
  const picture = createPicture(rows[0]?.length ?? 0, rows.length);
  rows.forEach((row, y) => {
    [...row].forEach((letter, x) => {
      picture.data.set(COLOURS[letter] ?? [0, 0, 0, 0], (y * picture.width + x) * 4);
    });
  });
  return picture;
}

describe("pixellab frames", () => {
  it("finds the box of the figure, and none in an empty picture", () => {
    expect(boundsOf(draw(["....", ".rr.", ".r.."]))).toEqual({
      left: 1,
      top: 1,
      right: 3,
      bottom: 3,
    });
    expect(boundsOf(draw(["..", ".."]))).toBeNull();
  });

  it("mirrors left and right", () => {
    expect(mirror(draw(["r.b"]))).toEqual(draw(["b.r"]));
  });

  it("counts the pixels that fall outside the cell", () => {
    const cell = createPicture(2, 1);
    expect(drawOn(cell, draw(["rb"]), 1, 0)).toBe(1);
    expect(cell).toEqual(draw([".r"]));
  });

  it("lowers head and chest by one pixel when breathing, feet still", () => {
    const standing = draw([".", "r", "r", "r", "r", "r", "r", "r", "b", "b", "b"]);
    const lowered = breatheOut(standing);
    expect(boundsOf(lowered)).toEqual({ left: 0, top: 2, right: 1, bottom: 11 });
    expect(lowered.data.subarray(-12)).toEqual(standing.data.subarray(-12));
  });

  it("measures the head on the upper half only", () => {
    expect(headWidth(draw([".rr..", ".rr..", "rrrrr", "rrrrr"]))).toBe(2);
  });

  it("spots colours the character does not have", () => {
    expect(foreignColourShare(draw(["rrrb"]), draw(["r"]))).toBe(0.25);
  });
});
