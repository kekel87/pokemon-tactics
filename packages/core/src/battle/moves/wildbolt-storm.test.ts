import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StatusType } from "../../enums/status-type";
import { Weather } from "../../enums/weather";
import { damageTo, playMove, setupMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Typhon Fulgurant (wildbolt-storm)", () => {
  it("strikes in a cone and may paralyze", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.1);
    const { events, foe } = playMove("wildbolt-storm", { foe: { position: { x: 4, y: 3 } } });

    expect(damageTo(events, "foe")).toBeGreaterThan(0);
    expect(foe.statusEffects[0]?.type).toBe(StatusType.Paralyzed);
  });

  it("never misses in rain", () => {
    const { engine, state } = setupMove("wildbolt-storm");
    const accuracy = () => engine.previewMove("caster", "wildbolt-storm", "foe")?.accuracy;

    expect(accuracy()).toBe(80);
    state.weather = Weather.Rain;
    expect(accuracy()).toBeNull();
  });
});
