import { describe, expect, it } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { BattleEventType } from "../../enums/battle-event-type";
import { Direction } from "../../enums/direction";
import { PlayerId } from "../../enums/player-id";
import { buildMoveTestEngine, MockPokemon } from "../../testing";

function exchange(attackerMove: string) {
  const defender = MockPokemon.fresh(MockPokemon.base, {
    id: "defender",
    playerId: PlayerId.Player1,
    position: { x: 2, y: 2 },
    orientation: Direction.South,
    moveIds: ["comeuppance"],
    currentHp: 200,
    maxHp: 200,
    derivedStats: { movement: 3, jump: 1, initiative: 100 },
  });
  const attacker = MockPokemon.fresh(MockPokemon.base, {
    id: "attacker",
    playerId: PlayerId.Player2,
    position: { x: 2, y: 3 },
    moveIds: [attackerMove],
    currentHp: 200,
    maxHp: 200,
    derivedStats: { movement: 3, jump: 1, initiative: 10 },
  });
  const { engine, state } = buildMoveTestEngine([defender, attacker], { random: () => 0.5 });
  engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: defender.id,
    moveId: "comeuppance",
    targetPosition: defender.position,
  });
  engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.EndTurn,
    pokemonId: defender.id,
    direction: Direction.South,
  });
  const result = engine.submitAction(PlayerId.Player2, {
    kind: ActionKind.UseMove,
    pokemonId: attacker.id,
    moveId: attackerMove,
    targetPosition: { x: 2, y: 2 },
  });
  return { result, state };
}

describe("comeuppance", () => {
  it("reflects x1.5 of the damage taken back at the attacker", () => {
    const { result, state } = exchange("scratch");
    const taken = 200 - (state.pokemon.get("defender")?.currentHp ?? 0);
    const reflected = 200 - (state.pokemon.get("attacker")?.currentHp ?? 0);
    expect(result.events.map((e) => e.type)).toContain(BattleEventType.DefenseTriggered);
    expect(taken).toBeGreaterThan(0);
    expect(reflected).toBe(Math.floor(taken * 1.5));
  });

  it("does not react to a Status move", () => {
    const { state } = exchange("smokescreen");
    expect(state.pokemon.get("attacker")?.currentHp).toBe(200);
  });
});
