import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { foreseenDamage, playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Aegis Maxima (behemoth-bash)", () => {
  it("hits the next tile harder than Tête de Fer, as forecast", () => {
    const ironHead = foreseenDamage(playMove("iron-head"));
    expect(foreseenDamage(playMove("behemoth-bash"))).toBeGreaterThan(ironHead);
  });

  it("does not reach two tiles away", () => {
    const far = { position: { x: 4, y: 2 } };
    expect(() => playMove("behemoth-bash", { foe: far, at: far.position })).toThrow("refused");
  });
});
