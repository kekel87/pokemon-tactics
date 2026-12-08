import { describe, expect, it } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { BattleEventType } from "../../enums/battle-event-type";
import { PlayerId } from "../../enums/player-id";
import { buildMoveTestEngine, MockPokemon } from "../../testing";

function setup() {
  const caster = MockPokemon.fresh(MockPokemon.base, {
    id: "caster",
    playerId: PlayerId.Player1,
    position: { x: 0, y: 0 },
    moveIds: ["power-split"],
    combatStats: { hp: 100, attack: 100, defense: 55, spAttack: 40, spDefense: 55, speed: 55 },
    derivedStats: { movement: 3, jump: 1, initiative: 100 },
  });
  const foe = MockPokemon.fresh(MockPokemon.base, {
    id: "foe",
    playerId: PlayerId.Player2,
    position: { x: 1, y: 0 },
    combatStats: { hp: 100, attack: 50, defense: 55, spAttack: 80, spDefense: 55, speed: 55 },
    derivedStats: { movement: 3, jump: 1, initiative: 10 },
  });
  return buildMoveTestEngine([caster, foe]);
}

describe("power-split", () => {
  it("averages Attack and Sp. Atk between caster and target", () => {
    const { engine, state } = setup();

    const result = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId: "power-split",
      targetPosition: { x: 1, y: 0 },
    });

    expect(result.success).toBe(true);
    expect(result.events.map((event) => event.type)).toContain(BattleEventType.PowerSplit);
    const caster = state.pokemon.get("caster");
    const foe = state.pokemon.get("foe");
    expect(caster?.attackStatOverride).toBe(75);
    expect(foe?.attackStatOverride).toBe(75);
    expect(caster?.spAttackStatOverride).toBe(60);
    expect(foe?.spAttackStatOverride).toBe(60);
  });
});
