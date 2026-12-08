import { describe, expect, it } from "vitest";
import { ActionError } from "../../enums/action-error";
import { ActionKind } from "../../enums/action-kind";
import { BattleEventType } from "../../enums/battle-event-type";
import { PlayerId } from "../../enums/player-id";
import { StatName } from "../../enums/stat-name";
import { buildMoveTestEngine, MockPokemon } from "../../testing";

function fire(foeX: number) {
  const attacker = MockPokemon.fresh(MockPokemon.base, {
    id: "attacker",
    playerId: PlayerId.Player1,
    position: { x: 0, y: 0 },
    moveIds: ["tearful-look"],
    derivedStats: { movement: 3, jump: 1, initiative: 100 },
  });
  const foe = MockPokemon.fresh(MockPokemon.base, {
    id: "foe",
    playerId: PlayerId.Player2,
    position: { x: foeX, y: 0 },
    derivedStats: { movement: 3, jump: 1, initiative: 10 },
  });
  const { engine, state } = buildMoveTestEngine([attacker, foe]);
  const result = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: attacker.id,
    moveId: "tearful-look",
    targetPosition: { x: foeX, y: 0 },
  });
  return { result, state };
}

describe("tearful-look", () => {
  it("lowers the target's Attack and Sp. Attack by one stage each at range 3", () => {
    const { result, state } = fire(3);
    const foe = state.pokemon.get("foe");
    expect(foe?.statStages[StatName.Attack]).toBe(-1);
    expect(foe?.statStages[StatName.SpAttack]).toBe(-1);
    expect(foe?.statStages[StatName.Defense]).toBe(0);
    expect(result.events.filter((e) => e.type === BattleEventType.StatChanged)).toHaveLength(2);
    expect(result.events.map((e) => e.type)).not.toContain(BattleEventType.DamageDealt);
  });

  it("cannot target a foe at distance 4", () => {
    const { result } = fire(4);
    expect(result.success).toBe(false);
    expect(result.error).toBe(ActionError.InvalidTarget);
  });
});
