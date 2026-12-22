import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Weather } from "../../enums/weather";
import { playMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Neigeux de Mots (chilly-reception)", () => {
  it("sets the snow then moves the user away", () => {
    const { state, caster } = playMove("chilly-reception", { at: { x: 0, y: 2 } });

    expect(state.weather).toBe(Weather.Snow);
    expect(state.weatherTurnsRemaining).toBe(5);
    expect(caster.position).toEqual({ x: 0, y: 2 });
  });
});
