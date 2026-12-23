import { describe, expect, it } from "vitest";
import { MockMove } from "../testing";
import { hitsDefense } from "./hits-defense";

describe("hitsDefense", () => {
  it("is true for physical moves and the special ones aimed at Defense", () => {
    expect(hitsDefense(MockMove.physical)).toBe(true);
    expect(hitsDefense(MockMove.special)).toBe(false);
    expect(hitsDefense({ ...MockMove.special, hitsPhysicalDefense: true })).toBe(true);
  });
});
