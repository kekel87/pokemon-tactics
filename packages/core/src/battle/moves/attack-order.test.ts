import { describe, expect, it } from "vitest";
import { ActionError } from "../../enums/action-error";
import { ActionKind } from "../../enums/action-kind";
import { BattleEventType } from "../../enums/battle-event-type";
import { PlayerId } from "../../enums/player-id";
import { buildMoveTestEngine, damageTo, MockPokemon } from "../../testing";

function fire(foeX: number, random = 0) {
  const attacker = MockPokemon.fresh(MockPokemon.base, {
    id: "attacker",
    playerId: PlayerId.Player1,
    position: { x: 0, y: 2 },
    moveIds: ["attack-order"],
    derivedStats: { movement: 3, jump: 1, initiative: 100 },
  });
  const foe = MockPokemon.fresh(MockPokemon.base, {
    id: "foe",
    playerId: PlayerId.Player2,
    position: { x: foeX, y: 2 },
    currentHp: 900,
    maxHp: 900,
    derivedStats: { movement: 3, jump: 1, initiative: 10 },
  });
  const { engine, state } = buildMoveTestEngine([attacker, foe], {
    gridSize: 8,
    random: () => random,
  });
  const result = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: attacker.id,
    moveId: "attack-order",
    targetPosition: { x: foeX, y: 2 },
  });
  return { result, state };
}

describe("attack-order", () => {
  it("hits a foe at the maximum range (2 tiles)", () => {
    expect(damageTo(fire(2).result.events, "foe")).toBeGreaterThan(0);
  });

  it("cannot target a foe beyond the range", () => {
    const { result } = fire(3);
    expect(result.success).toBe(false);
    expect(result.error).toBe(ActionError.InvalidTarget);
  });

  it("crits on a 10% roll (stage 1 = 1/8, a normal move is 1/24)", () => {
    expect(fire(1, 0.1).result.events.map((event) => event.type)).toContain(
      BattleEventType.CriticalHit,
    );
  });

  it("does not crit on a 50% roll", () => {
    expect(fire(1, 0.5).result.events.map((event) => event.type)).not.toContain(
      BattleEventType.CriticalHit,
    );
  });
});
