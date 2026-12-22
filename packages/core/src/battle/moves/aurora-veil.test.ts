import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { AuraKind } from "../../enums/aura-kind";
import { PlayerId } from "../../enums/player-id";
import { Weather } from "../../enums/weather";
import { CASTER_TILE, setupMove } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Voile Aurore (aurora-veil)", () => {
  function snowBattle(weather: Weather) {
    const { engine, state } = setupMove("aurora-veil");
    state.weather = weather;
    state.weatherTurnsRemaining = 5;
    return { engine, state };
  }

  it("needs snow", () => {
    const { engine } = snowBattle(Weather.None);
    const result = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId: "aurora-veil",
      targetPosition: CASTER_TILE,
    });

    expect(result.success).toBe(false);
  });

  it("goes up under snow and halves both physical and special damage", () => {
    const { engine, state } = snowBattle(Weather.Snow);
    const before = ["tackle", "swift"].map(
      (id) => engine.estimateDamage("foe", id, "caster")?.max ?? 0,
    );
    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId: "aurora-veil",
      targetPosition: CASTER_TILE,
    });

    expect(state.auras.map((aura) => aura.kind)).toEqual([AuraKind.AuroraVeil]);
    const after = ["tackle", "swift"].map(
      (id) => engine.estimateDamage("foe", id, "caster")?.max ?? 0,
    );
    for (const [index, damage] of after.entries()) {
      expect(damage / (before[index] ?? 0)).toBeLessThan(0.6);
    }
  });
});
