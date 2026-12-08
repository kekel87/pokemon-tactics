import { describe, expect, it } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { PlayerId } from "../../enums/player-id";
import { StatName } from "../../enums/stat-name";
import { buildMoveTestEngine, damageTo, MockPokemon } from "../../testing";

function fire(foeX: number, foeY = 2, attackerHp = 100, roll = 0.5) {
  const attacker = MockPokemon.fresh(MockPokemon.base, {
    id: "attacker",
    playerId: PlayerId.Player1,
    position: { x: 0, y: 2 },
    moveIds: ["silver-wind"],
    currentHp: attackerHp,
    maxHp: 100,
    derivedStats: { movement: 3, jump: 1, initiative: 100 },
  });
  const foe = MockPokemon.fresh(MockPokemon.base, {
    id: "foe",
    playerId: PlayerId.Player2,
    position: { x: foeX, y: foeY },
    currentHp: 500,
    maxHp: 500,
    derivedStats: { movement: 3, jump: 1, initiative: 10 },
  });
  const { engine, state } = buildMoveTestEngine([attacker, foe], { random: () => roll });
  const result = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: attacker.id,
    moveId: "silver-wind",
    targetPosition: { x: 1, y: 2 },
  });
  return { result, state };
}

describe("silver-wind", () => {
  it("hits a foe adjacent in the cone", () => {
    expect(damageTo(fire(1).result.events, "foe")).toBeGreaterThan(0);
  });

  it("hits a foe at the far end of the cone (3 tiles)", () => {
    expect(damageTo(fire(3).result.events, "foe")).toBeGreaterThan(0);
  });

  it("does not hit a foe beyond the cone range", () => {
    expect(damageTo(fire(4).result.events, "foe")).toBe(0);
  });

  it("does not hit a foe off the cone axis", () => {
    expect(damageTo(fire(0, 4).result.events, "foe")).toBe(0);
  });

  it("raises all five of the caster's stats by one stage on the shared 10% roll", () => {
    const { state } = fire(1, 2, 100, 0);
    const stages = state.pokemon.get("attacker")?.statStages;
    expect(stages?.[StatName.Attack]).toBe(1);
    expect(stages?.[StatName.Defense]).toBe(1);
    expect(stages?.[StatName.SpAttack]).toBe(1);
    expect(stages?.[StatName.SpDefense]).toBe(1);
    expect(stages?.[StatName.Speed]).toBe(1);
  });

  it("raises nothing on an unlucky roll", () => {
    const { state } = fire(1, 2, 100, 0.99);
    const stages = Object.values(state.pokemon.get("attacker")?.statStages ?? {});
    expect(stages.reduce((sum, stage) => sum + stage, 0)).toBe(0);
  });
});
