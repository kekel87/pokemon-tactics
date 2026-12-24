import { loadData } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { DefensiveKind } from "../enums/defensive-kind";
import { PokemonType } from "../enums/pokemon-type";
import { CASTER_TILE, FOE_TILE, setupMove } from "../testing";
import type { AiProfile } from "../types/ai-profile";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { Position } from "../types/position";
import { scoreAction } from "./action-scorer";
import { HARD_PROFILE, MEDIUM_PROFILE } from "./ai-profiles";

const MOVES = new Map(loadData().moves.map((move) => [move.id, move]));

function score(
  moveId: string,
  targetPosition: Position,
  foe: Partial<PokemonInstance>,
  profile: AiProfile = HARD_PROFILE,
): number {
  const { engine, state } = setupMove(moveId, { foe });
  const action = { kind: ActionKind.UseMove, pokemonId: "caster", moveId, targetPosition };
  return scoreAction(action, state, MOVES, engine, profile);
}

describe("the AI and the shields that punish contact", () => {
  it("puts Rempart Brûlant up more gladly against a mon it can burn", () => {
    const against = (type: PokemonType) =>
      score("burning-bulwark", CASTER_TILE, { moveIds: ["tackle"], typeOverride: [type] });
    expect(against(PokemonType.Normal)).toBeGreaterThan(against(PokemonType.Fire));
    expect(against(PokemonType.Fire)).toBeGreaterThan(0);
  });

  it("reads no immunity to burns it was not shown", () => {
    const against = (foe: Partial<PokemonInstance>, profile: AiProfile) =>
      score("burning-bulwark", CASTER_TILE, { moveIds: ["tackle"], ...foe }, profile);
    const veiled = { abilityId: "water-veil" };
    expect(against(veiled, MEDIUM_PROFILE)).toBe(against({}, MEDIUM_PROFILE));
    expect(against({ ...veiled, revealedAbility: true }, MEDIUM_PROFILE)).toBeLessThan(
      against({}, MEDIUM_PROFILE),
    );
    expect(against(veiled, HARD_PROFILE)).toBeLessThan(against({}, HARD_PROFILE));
  });

  it.each([DefensiveKind.Obstruct, DefensiveKind.SilkTrap, DefensiveKind.BurningBulwark])(
    "strikes no %s it sees, but gives its status move",
    (kind) => {
      const foe = { activeDefense: { kind, appliedAtAction: 0 } };
      expect(score("tackle", FOE_TILE, foe)).toBeLessThan(0);
      expect(score("thunder-wave", FOE_TILE, foe)).toBeGreaterThan(0);
    },
  );
});
