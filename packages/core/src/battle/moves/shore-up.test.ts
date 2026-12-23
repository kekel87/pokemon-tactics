import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { PlayerId } from "../../enums/player-id";
import { StatusType } from "../../enums/status-type";
import { Weather } from "../../enums/weather";
import { CASTER_TILE, selectableMoves, setupMove, volatile } from "../../testing";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

function healedUnder(weather: Weather, abilityId?: string): number {
  const { engine, state } = setupMove("shore-up", { caster: { currentHp: 1 }, foe: { abilityId } });
  state.weather = weather;
  engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: "caster",
    moveId: "shore-up",
    targetPosition: CASTER_TILE,
  });
  return (state.pokemon.get("caster")?.currentHp ?? 0) - 1;
}

describe("Amass'Sable (shore-up)", () => {
  it.each([
    ["no weather", Weather.None, 200],
    ["the sun", Weather.Sun, 200],
    ["the rain", Weather.Rain, 200],
    ["a sandstorm", Weather.Sandstorm, 266],
  ])("heals under %s", (_name, weather, healed) => {
    expect(healedUnder(weather)).toBe(healed);
  });

  it("ignores a sandstorm Ciel Gris has silenced", () => {
    expect(healedUnder(Weather.Sandstorm, "cloud-nine")).toBe(200);
  });

  it("can't be chosen under Anti-Soin", () => {
    const battle = setupMove("shore-up", {
      caster: { currentHp: 1, ...volatile(StatusType.HealBlocked, 3) },
    });
    expect(selectableMoves(battle)).not.toContain("shore-up");
  });
});
