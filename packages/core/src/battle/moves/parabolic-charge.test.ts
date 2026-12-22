import { describe, expect, it } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { BattleEventType } from "../../enums/battle-event-type";
import { PlayerId } from "../../enums/player-id";
import { buildMoveTestEngine, damageTo, MockPokemon } from "../../testing";

function cast(foeXs: number[]) {
  const caster = MockPokemon.fresh(MockPokemon.base, {
    id: "caster",
    playerId: PlayerId.Player1,
    position: { x: 2, y: 2 },
    moveIds: ["parabolic-charge"],
    currentHp: 100,
    maxHp: 200,
    derivedStats: { movement: 3, jump: 1, initiative: 100 },
  });
  const foes = foeXs.map((x) =>
    MockPokemon.fresh(MockPokemon.base, {
      id: `foe-${x}`,
      playerId: PlayerId.Player2,
      position: { x, y: 2 },
      currentHp: 500,
      maxHp: 500,
      derivedStats: { movement: 3, jump: 1, initiative: 10 },
    }),
  );
  const { engine, state } = buildMoveTestEngine([caster, ...foes], { random: () => 0.5 });
  const result = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: caster.id,
    moveId: "parabolic-charge",
    targetPosition: caster.position,
  });
  return { result, state };
}

describe("parabolic-charge", () => {
  it("hits foes within radius 1 of the caster but not those farther away", () => {
    const { result } = cast([3, 5]);
    expect(damageTo(result.events, "foe-3")).toBeGreaterThan(0);
    expect(damageTo(result.events, "foe-5")).toBe(0);
  });

  it("heals the caster for half of the damage dealt to each target", () => {
    const { result, state } = cast([3, 1]);
    const healed = ["foe-3", "foe-1"].reduce(
      (sum, foe) => sum + Math.floor(damageTo(result.events, foe) / 2),
      0,
    );
    expect(result.events.map((e) => e.type)).toContain(BattleEventType.HpRestored);
    expect(state.pokemon.get("caster")?.currentHp).toBe(100 + healed);
  });
});
