import { loadData } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { PlayerId } from "../enums/player-id";
import { PokemonType } from "../enums/pokemon-type";
import { CASTER_TILE, FOE_TILE, setupMove } from "../testing";
import type { AiProfile } from "../types/ai-profile";
import type { PokemonInstance } from "../types/pokemon-instance";
import { scoreAction } from "./action-scorer";
import { HARD_PROFILE, MEDIUM_PROFILE } from "./ai-profiles";

const MOVES = new Map(loadData().moves.map((move) => [move.id, move]));

type Mon = Partial<PokemonInstance>;

/** What the profile thinks of `moveId` on the foe, a teammate of the foe standing next to it. */
function judge(profile: AiProfile, moveId: string, foe: Mon, mate: Mon, targetPosition = FOE_TILE) {
  const { engine, state } = setupMove(moveId, {
    foe,
    ally: { playerId: PlayerId.Player2, position: { x: 4, y: 2 }, ...mate },
  });
  return scoreAction(
    { kind: ActionKind.UseMove, pokemonId: "caster", moveId, targetPosition },
    state,
    MOVES,
    engine,
    profile,
  );
}

describe("a veil the AI has not seen yet", () => {
  const grass = { typeOverride: [PokemonType.Grass] };

  it.each([
    ["Gluco-Voile", "hypnosis", "sweet-veil", {}],
    ["Aroma-Voile", "taunt", "aroma-veil", {}],
    ["Flora-Voile", "leer", "flower-veil", grass],
  ])("%s weighs nothing on %s until revealed", (_label, moveId, abilityId, foe) => {
    const plain = judge(MEDIUM_PROFILE, moveId, foe, {});

    expect(plain).toBeGreaterThan(0);
    expect(judge(MEDIUM_PROFILE, moveId, { ...foe, abilityId }, {})).toBe(plain);
    expect(judge(MEDIUM_PROFILE, moveId, foe, { abilityId })).toBe(plain);
    const seen = { abilityId, revealedAbility: true };
    expect(judge(MEDIUM_PROFILE, moveId, { ...foe, ...seen }, {})).toBeLessThan(plain);
    expect(judge(MEDIUM_PROFILE, moveId, foe, seen)).toBeLessThan(plain);
    expect(judge(HARD_PROFILE, moveId, foe, { abilityId })).toBeLessThan(
      judge(HARD_PROFILE, moveId, foe, {}),
    );
  });

  it("the AI does not try Repos when it can't sleep", () => {
    const restScore = (caster: Mon) => {
      const { engine, state } = setupMove("rest", { caster: { currentHp: 60, ...caster } });
      return scoreAction(
        {
          kind: ActionKind.UseMove,
          pokemonId: "caster",
          moveId: "rest",
          targetPosition: CASTER_TILE,
        },
        state,
        MOVES,
        engine,
        MEDIUM_PROFILE,
      );
    };

    expect(restScore({})).toBeGreaterThan(0);
    expect(restScore({ abilityId: "insomnia" })).toBeLessThan(0);
  });
});
