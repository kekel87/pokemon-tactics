import { describe, expect, it } from "vitest";
import { ActionError } from "../../enums/action-error";
import { ActionKind } from "../../enums/action-kind";
import { PlayerId } from "../../enums/player-id";
import { StatName } from "../../enums/stat-name";
import { buildMoveTestEngine, damageTo, MockPokemon } from "../../testing";

function fire(foeX: number, foeY = 2, random = 0) {
  const attacker = MockPokemon.fresh(MockPokemon.base, {
    id: "attacker",
    playerId: PlayerId.Player1,
    position: { x: 0, y: 2 },
    moveIds: ["luster-purge"],

    derivedStats: { movement: 3, jump: 1, initiative: 100 },
  });
  const foe = MockPokemon.fresh(MockPokemon.base, {
    id: "foe",
    playerId: PlayerId.Player2,
    position: { x: foeX, y: foeY },
    currentHp: 900,
    maxHp: 900,
    derivedStats: { movement: 3, jump: 1, initiative: 10 },
  });
  const { engine, state } = buildMoveTestEngine([attacker, foe], { random: () => random });
  const result = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: attacker.id,
    moveId: "luster-purge",
    targetPosition: { x: foeX, y: foeY },
  });
  return { result, state };
}

describe("luster-purge", () => {
  it("hits a foe at the maximum range (4 tiles)", () => {
    expect(damageTo(fire(4).result.events, "foe")).toBeGreaterThan(0);
  });

  it("cannot target a foe beyond the range", () => {
    const { result } = fire(5);
    expect(result.success).toBe(false);
    expect(result.error).toBe(ActionError.InvalidTarget);
  });

  it("lowers the foe's Special Defense on a lucky 50% roll", () => {
    const { state } = fire(2, 2, 0);
    expect(state.pokemon.get("foe")?.statStages[StatName.SpDefense]).toBe(-1);
  });

  it("leaves the foe's Special Defense alone on an unlucky roll", () => {
    const { state } = fire(2, 2, 0.99);
    expect(state.pokemon.get("foe")?.statStages[StatName.SpDefense]).toBe(0);
  });
});
