import { describe, expect, it } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { BattleEventType } from "../../enums/battle-event-type";
import { PlayerId } from "../../enums/player-id";
import { buildMoveTestEngine, damageTo, MockPokemon } from "../../testing";

function fire(foeXs: number[]) {
  const attacker = MockPokemon.fresh(MockPokemon.base, {
    id: "attacker",
    playerId: PlayerId.Player1,
    position: { x: 0, y: 0 },
    moveIds: ["twin-beam"],
    derivedStats: { movement: 3, jump: 1, initiative: 100 },
  });
  const foes = foeXs.map((x) =>
    MockPokemon.fresh(MockPokemon.base, {
      id: `foe-${x}`,
      playerId: PlayerId.Player2,
      position: { x, y: 0 },
      currentHp: 500,
      maxHp: 500,
      derivedStats: { movement: 3, jump: 1, initiative: 10 },
    }),
  );
  const { engine } = buildMoveTestEngine([attacker, ...foes], { random: () => 0.5 });
  return engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: attacker.id,
    moveId: "twin-beam",
    targetPosition: { x: 1, y: 0 },
  });
}

describe("twin-beam", () => {
  it("strikes the target twice", () => {
    const result = fire([2]);
    const hits = result.events.filter(
      (e) => e.type === BattleEventType.DamageDealt && e.targetId === "foe-2",
    );
    expect(hits).toHaveLength(2);
    expect(result.events.map((e) => e.type)).toContain(BattleEventType.MultiHitComplete);
  });

  it("hits a foe at the far end of the 3-tile line", () => {
    expect(damageTo(fire([3]).events, "foe-3")).toBeGreaterThan(0);
  });

  it("does not reach a foe beyond the line", () => {
    expect(damageTo(fire([4]).events, "foe-4")).toBe(0);
  });
});
