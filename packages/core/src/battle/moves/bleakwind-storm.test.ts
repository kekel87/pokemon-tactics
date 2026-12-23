import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StatName } from "../../enums/stat-name";
import { Weather } from "../../enums/weather";
import { damageTo, playMove, setupMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Typhon Hivernal (bleakwind-storm)", () => {
  it("strikes in a cone and may lower Speed", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.2);
    const { events, foe } = playMove("bleakwind-storm", { foe: { position: { x: 4, y: 3 } } });

    expect(damageTo(events, "foe")).toBeGreaterThan(0);
    expect(foe.statStages[StatName.Speed]).toBe(-1);
  });

  it("leaves Speed alone on an unlucky roll", () => {
    expect(playMove("bleakwind-storm").foe.statStages[StatName.Speed]).toBe(0);
  });

  it("never misses in rain", () => {
    const { engine, state } = setupMove("bleakwind-storm");
    const accuracy = () => engine.previewMove("caster", "bleakwind-storm", "foe")?.accuracy;

    expect(accuracy()).toBe(80);
    state.weather = Weather.Rain;
    expect(accuracy()).toBeNull();
  });
});
