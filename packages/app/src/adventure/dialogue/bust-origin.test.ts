import { describe, expect, it } from "vitest";
import { bustOrigin } from "./bust-origin";

/** Un rectangle plein dans un portrait de 80×80. */
const block = (left: number, top: number, width: number, height: number) => ({
  width: 80,
  height: 80,
  isDrawn: (x: number, y: number) => x >= left && x < left + width && y >= top && y < top + height,
});

describe("bustOrigin", () => {
  it("frames the head of a small character drawn low", () => {
    expect(bustOrigin(block(34, 38, 12, 42), 40)).toEqual([20, 35]);
  });

  it("follows a character drawn on the side", () => {
    expect(bustOrigin(block(50, 10, 20, 70), 40)).toEqual([40, 7]);
  });

  it("never leaves the portrait", () => {
    expect(bustOrigin(block(0, 0, 10, 80), 40)).toEqual([0, 0]);
    expect(bustOrigin(block(70, 70, 10, 10), 40)).toEqual([40, 40]);
  });
});
