import { describe, expect, it } from "vitest";
import { ActionError } from "../../enums/action-error";
import { ActionKind } from "../../enums/action-kind";
import { PlayerId } from "../../enums/player-id";
import { StatName } from "../../enums/stat-name";
import { buildMoveTestEngine, damageTo, MockPokemon } from "../../testing";
import type { PokemonInstance } from "../../types/pokemon-instance";

function fire(foeX: number, attackerOverrides: Partial<PokemonInstance> = {}) {
  const attacker = MockPokemon.fresh(MockPokemon.base, {
    id: "attacker",
    playerId: PlayerId.Player1,
    position: { x: 0, y: 2 },
    moveIds: ["power-trip"],
    derivedStats: { movement: 3, jump: 1, initiative: 100 },
    ...attackerOverrides,
  });
  const foe = MockPokemon.fresh(MockPokemon.base, {
    id: "foe",
    playerId: PlayerId.Player2,
    position: { x: foeX, y: 2 },
    currentHp: 900,
    maxHp: 900,
    derivedStats: { movement: 3, jump: 1, initiative: 10 },
  });
  const { engine } = buildMoveTestEngine([attacker, foe], { random: () => 0.5 });
  return engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: attacker.id,
    moveId: "power-trip",
    targetPosition: { x: foeX, y: 2 },
  });
}

describe("power-trip", () => {
  it("hits an adjacent foe", () => {
    expect(damageTo(fire(1).events, "foe")).toBeGreaterThan(0);
  });

  it("cannot target a foe at distance 2", () => {
    const result = fire(2);
    expect(result.success).toBe(false);
    expect(result.error).toBe(ActionError.InvalidTarget);
  });

  it("hits harder with positive stat stages than from neutral", () => {
    const boostedStages = { ...MockPokemon.base.statStages };
    boostedStages[StatName.Defense] = 3;
    boostedStages[StatName.Speed] = 3;
    const base = damageTo(fire(1).events, "foe");
    const boosted = damageTo(fire(1, { statStages: boostedStages }).events, "foe");
    expect(boosted).toBeGreaterThan(base);
  });
});
