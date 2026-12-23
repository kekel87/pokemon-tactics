import { describe, expect, it } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { BattleEventType } from "../../enums/battle-event-type";
import { PlayerId } from "../../enums/player-id";
import { PokemonType } from "../../enums/pokemon-type";
import { buildMoveTestEngine, MockPokemon } from "../../testing";
import type { PokemonInstance } from "../../types/pokemon-instance";

function chargeFrom(definitionId: string, copiedFormId?: string) {
  const caster = MockPokemon.fresh(MockPokemon.base, {
    id: "caster",
    definitionId,
    playerId: PlayerId.Player1,
    position: { x: 0, y: 0 },
    moveIds: ["raging-bull"],
    derivedStats: { movement: 3, jump: 1, initiative: 100 },
  });
  const ghost = MockPokemon.fresh(MockPokemon.base, {
    id: "ghost",
    playerId: PlayerId.Player2,
    position: { x: 2, y: 0 },
    derivedStats: { movement: 3, jump: 1, initiative: 10 },
    typeOverride: [PokemonType.Ghost],
  });
  const { engine, state } = buildMoveTestEngine([caster, ghost]);
  const placed = state.pokemon.get("caster");
  if (placed && copiedFormId !== undefined) {
    placed.transformState = {
      definitionId: copiedFormId,
      types: [PokemonType.Normal],
      movePp: { "raging-bull": 5 },
      moveIds: ["raging-bull"],
    } as unknown as NonNullable<PokemonInstance["transformState"]>;
  }
  const shownType = engine.getEffectiveMove("caster", "raging-bull")?.type;
  const tooltipType = engine.previewCasterMoveContext("caster", "raging-bull")?.resolvedMove.type;
  const forecast = engine.estimateDamage("caster", "raging-bull", "ghost");
  const strike = () => {
    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId: "raging-bull",
      targetPosition: { x: 2, y: 0 },
    });
    return ghost.maxHp - (state.pokemon.get("ghost")?.currentHp ?? 0);
  };
  return { strike, shownType, tooltipType, forecast };
}

describe("raging-bull", () => {
  it.each([
    ["tauros-paldea-combat", PokemonType.Fighting],
    ["tauros-paldea-blaze", PokemonType.Fire],
    ["tauros-paldea-aqua", PokemonType.Water],
    ["tauros", PokemonType.Normal],
  ])("%s strikes with type %s", (definitionId, type) => {
    const { shownType, tooltipType } = chargeFrom(definitionId);

    expect(shownType).toBe(type);
    expect(tooltipType).toBe(type);
  });

  it("forecasts and deals damage to a Ghost with the Blaze Breed's Fire type only", () => {
    const blaze = chargeFrom("tauros-paldea-blaze");
    const combat = chargeFrom("tauros-paldea-combat");

    expect(blaze.forecast?.max).toBeGreaterThan(0);
    expect(combat.forecast?.max).toBe(0);
    expect(blaze.strike()).toBeGreaterThan(0);
    expect(combat.strike()).toBe(0);
  });

  it("takes the type of the breed its user has copied", () => {
    expect(chargeFrom("ditto", "tauros-paldea-aqua").shownType).toBe(PokemonType.Water);
  });

  it("hits enemy at distance 2 and repositions caster adjacent to target", () => {
    const caster = MockPokemon.fresh(MockPokemon.base, {
      id: "caster",
      playerId: PlayerId.Player1,
      position: { x: 0, y: 0 },
      moveIds: ["raging-bull"],
      derivedStats: { movement: 3, jump: 1, initiative: 100 },
    });
    const target = MockPokemon.fresh(MockPokemon.base, {
      id: "target-1",
      playerId: PlayerId.Player2,
      position: { x: 2, y: 0 },
      derivedStats: { movement: 3, jump: 1, initiative: 10 },
    });
    const hpBefore = target.currentHp;
    const { engine, state } = buildMoveTestEngine([caster, target]);

    const result = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: caster.id,
      moveId: "raging-bull",
      targetPosition: { x: 2, y: 0 },
    });

    expect(result.success).toBe(true);
    expect(result.events.map((e) => e.type)).toContain(BattleEventType.DamageDealt);
    expect(state.pokemon.get(target.id)?.currentHp).toBeLessThan(hpBefore);
    expect(state.pokemon.get(caster.id)?.position).toEqual({ x: 1, y: 0 });
  });

  it("repositions caster without damage when dashing into empty space", () => {
    const caster = MockPokemon.fresh(MockPokemon.base, {
      id: "caster",
      playerId: PlayerId.Player1,
      position: { x: 2, y: 2 },
      moveIds: ["raging-bull"],
      derivedStats: { movement: 3, jump: 1, initiative: 100 },
    });
    const foe = MockPokemon.fresh(MockPokemon.base, {
      id: "foe-1",
      playerId: PlayerId.Player2,
      position: { x: 0, y: 0 },
      derivedStats: { movement: 3, jump: 1, initiative: 10 },
    });
    const { engine, state } = buildMoveTestEngine([caster, foe]);
    const foeHpBefore = foe.currentHp;

    const result = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: caster.id,
      moveId: "raging-bull",
      targetPosition: { x: 2, y: 4 },
    });

    expect(result.success).toBe(true);
    expect(result.events.map((e) => e.type)).not.toContain(BattleEventType.DamageDealt);
    expect(state.pokemon.get(caster.id)?.position).toEqual({ x: 2, y: 4 });
    expect(state.pokemon.get(foe.id)?.currentHp).toBe(foeHpBefore);
  });

  it("does not consume hasMoved after dashing", () => {
    const caster = MockPokemon.fresh(MockPokemon.base, {
      id: "caster",
      playerId: PlayerId.Player1,
      position: { x: 2, y: 2 },
      moveIds: ["raging-bull"],
      derivedStats: { movement: 3, jump: 1, initiative: 100 },
    });
    const foe = MockPokemon.fresh(MockPokemon.base, {
      id: "foe-1",
      playerId: PlayerId.Player2,
      position: { x: 0, y: 0 },
      derivedStats: { movement: 3, jump: 1, initiative: 10 },
    });
    const { engine } = buildMoveTestEngine([caster, foe]);

    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: caster.id,
      moveId: "raging-bull",
      targetPosition: { x: 2, y: 4 },
    });

    const moveResult = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.Move,
      pokemonId: caster.id,
      path: [{ x: 2, y: 3 }],
    });

    expect(moveResult.success).toBe(true);
  });
});
