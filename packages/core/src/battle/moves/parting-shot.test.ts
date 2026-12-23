import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../../enums/action-kind";
import { BattleEventType } from "../../enums/battle-event-type";
import { DefensiveKind } from "../../enums/defensive-kind";
import { HitAndRunRetreatFallbackReason } from "../../enums/hit-and-run-retreat-fallback-reason";
import { PlayerId } from "../../enums/player-id";
import { CASTER_TILE, FOE_TILE, MockPokemon, setupMove } from "../../testing";
import type { PokemonInstance } from "../../types/pokemon-instance";

beforeEach(() => {
  vi.spyOn(Math, "random").mockReturnValue(0.3);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const RETREAT = { x: 0, y: 2 };

function part(foe: Partial<PokemonInstance> = {}, caster: Partial<PokemonInstance> = {}) {
  const { engine, state } = setupMove("parting-shot", { foe, caster });
  const { events } = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: "caster",
    moveId: "parting-shot",
    targetPosition: foe.position ?? FOE_TILE,
    retreatPosition: RETREAT,
  });
  return {
    events,
    position: state.pokemon.get("caster")?.position,
    casterStages: state.pokemon.get("caster")?.statStages,
    foeStages: state.pokemon.get("foe")?.statStages,
  };
}

function staged(attack: number, spAttack: number): Partial<PokemonInstance> {
  return { statStages: { ...MockPokemon.base.statStages, attack, spAttack } };
}

describe("Dernier Mot (parting-shot)", () => {
  it("lowers both attack stats of a foe two tiles away, then retreats", () => {
    const { foeStages, position } = part({ position: { x: 4, y: 2 } });

    expect(foeStages).toMatchObject({ attack: -1, spAttack: -1 });
    expect(position).toEqual(RETREAT);
  });

  it("retreats if only one of the two could drop", () => {
    expect(part(staged(-6, 0)).position).toEqual(RETREAT);
  });

  it.each<[string, Partial<PokemonInstance>]>([
    ["at the lowest already", staged(-6, -6)],
    ["with Corps Sain", { abilityId: "clear-body" }],
    ["behind Abri", { activeDefense: { kind: DefensiveKind.Protect, appliedAtAction: 0 } }],
  ])("stays where it is against a foe %s", (_name, foe) => {
    const { events, position } = part(foe);

    expect(position).toEqual(CASTER_TILE);
    expect(events).toContainEqual({
      type: BattleEventType.HitAndRunRetreatFallback,
      pokemonId: "caster",
      reason: HitAndRunRetreatFallbackReason.NoEffect,
    });
  });

  it("is heard through a Clone, but not by Anti-Bruit", () => {
    expect(part({ substituteHp: 100 }).foeStages).toMatchObject({ attack: -1 });
    const deaf = part({ abilityId: "soundproof" });
    expect(deaf.foeStages).toMatchObject({ attack: 0 });
    expect(deaf.position).toEqual(CASTER_TILE);
  });

  it("gets the drop back from Armure Miroir and still retreats", () => {
    const { casterStages, foeStages, position } = part({ abilityId: "mirror-armor" });

    expect(foeStages).toMatchObject({ attack: 0, spAttack: 0 });
    expect(casterStages).toMatchObject({ attack: -1, spAttack: -1 });
    expect(position).toEqual(RETREAT);
  });

  it("comes back whole from Miroir Magik, its user staying put", () => {
    const { casterStages, position } = part({ abilityId: "magic-bounce" });

    expect(casterStages).toMatchObject({ attack: -1, spAttack: -1 });
    expect(position).toEqual(CASTER_TILE);
  });

  it("retreats from Contestation, whose stats rise instead", () => {
    const { foeStages, position } = part({ abilityId: "contrary" });

    expect(foeStages).toMatchObject({ attack: 1, spAttack: 1 });
    expect(position).toEqual(RETREAT);
  });
});
