import { describe, expect, it } from "vitest";
import { ActionError } from "../../enums/action-error";
import { ActionKind } from "../../enums/action-kind";
import { BattleEventType } from "../../enums/battle-event-type";
import { PlayerId } from "../../enums/player-id";
import { buildMoveTestEngine, damageTo, MockPokemon } from "../../testing";

function fire(foeX: number, foeY = 2, random = 0) {
  const attacker = MockPokemon.fresh(MockPokemon.base, {
    id: "attacker",
    playerId: PlayerId.Player1,
    position: { x: 0, y: 2 },
    moveIds: ["double-slap"],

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
    moveId: "double-slap",
    targetPosition: { x: foeX, y: foeY },
  });
  return { result, state };
}

describe("double-slap", () => {
  it("hits an adjacent foe", () => {
    expect(damageTo(fire(1).result.events, "foe")).toBeGreaterThan(0);
  });

  it("cannot target a foe at distance 2", () => {
    const { result } = fire(2);
    expect(result.success).toBe(false);
    expect(result.error).toBe(ActionError.InvalidTarget);
  });

  it("strikes between 2 and 5 times", () => {
    const hits = fire(1, 2, 0).result.events.filter(
      (e) => e.type === BattleEventType.DamageDealt && e.targetId === "foe",
    );
    expect(hits.length).toBeGreaterThanOrEqual(2);
    expect(hits.length).toBeLessThanOrEqual(5);
  });

  it("completes the multi-hit sequence", () => {
    expect(fire(1).result.events.map((e) => e.type)).toContain(BattleEventType.MultiHitComplete);
  });
});
