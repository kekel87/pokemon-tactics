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
    moveIds: ["triple-kick"],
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
    moveId: "triple-kick",
    targetPosition: { x: foeX, y: 0 },
  });
}

function hitAmounts(events: ReturnType<typeof fire>["events"]): number[] {
  return events.flatMap((e) =>
    e.type === BattleEventType.DamageDealt && e.targetId === "foe" ? [e.amount] : [],
  );
}

describe("triple-kick", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("lands 3 hits with escalating power (10, 20, 30)", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const amounts = hitAmounts(fire(1).events);
    const [first = 0, second = 0, third = 0] = amounts;
    expect(amounts).toHaveLength(3);
    expect(second).toBeGreaterThan(first);
    expect(third).toBeGreaterThan(second);
  });

  it("stops at the first hit when the second per-hit accuracy check fails", () => {
    vi.spyOn(Math, "random")
      .mockReturnValueOnce(0)
      .mockReturnValueOnce(0)
      .mockReturnValueOnce(0)
      .mockReturnValue(0.95);
    expect(hitAmounts(fire(1).events)).toHaveLength(1);
  });

  it("misses entirely when the first accuracy check fails", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.95);
    const result = fire(1);
    expect(hitAmounts(result.events)).toHaveLength(0);
    expect(result.events.map((e) => e.type)).toContain(BattleEventType.MoveMissed);
  });

  it("cannot target a foe at distance 2", () => {
    const result = fire(2);
    expect(result.success).toBe(false);
    expect(result.error).toBe(ActionError.InvalidTarget);
  });
});
