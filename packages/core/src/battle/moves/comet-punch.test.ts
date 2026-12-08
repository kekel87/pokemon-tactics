import { afterEach, describe, expect, it, vi } from "vitest";
import { ActionError } from "../../enums/action-error";
import { ActionKind } from "../../enums/action-kind";
import { BattleEventType } from "../../enums/battle-event-type";
import { PlayerId } from "../../enums/player-id";
import { buildMoveTestEngine, MockPokemon } from "../../testing";

function fire(foeX: number) {
  const attacker = MockPokemon.fresh(MockPokemon.base, {
    id: "attacker",
    playerId: PlayerId.Player1,
    position: { x: 0, y: 0 },
    moveIds: ["comet-punch"],
    derivedStats: { movement: 3, jump: 1, initiative: 100 },
  });
  const foe = MockPokemon.fresh(MockPokemon.base, {
    id: "foe",
    playerId: PlayerId.Player2,
    position: { x: foeX, y: 0 },
    currentHp: 900,
    maxHp: 900,
    derivedStats: { movement: 3, jump: 1, initiative: 10 },
  });
  const { engine } = buildMoveTestEngine([attacker, foe]);
  return engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: attacker.id,
    moveId: "comet-punch",
    targetPosition: { x: foeX, y: 0 },
  });
}

describe("comet-punch", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("strikes an adjacent foe between 2 and 5 times", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const result = fire(1);
    const hits = result.events.filter(
      (e) => e.type === BattleEventType.DamageDealt && e.targetId === "foe",
    );
    expect(hits.length).toBeGreaterThanOrEqual(2);
    expect(hits.length).toBeLessThanOrEqual(5);
    expect(result.events.map((e) => e.type)).toContain(BattleEventType.MultiHitComplete);
  });

  it("cannot target a foe at distance 2", () => {
    const result = fire(2);
    expect(result.success).toBe(false);
    expect(result.error).toBe(ActionError.InvalidTarget);
  });
});
