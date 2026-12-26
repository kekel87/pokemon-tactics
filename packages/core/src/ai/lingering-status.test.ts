import { loadData } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { PlayerId } from "../enums/player-id";
import { PokemonType } from "../enums/pokemon-type";
import { StatName } from "../enums/stat-name";
import { StatusType } from "../enums/status-type";
import { FOE_TILE, MockPokemon, setupMove, volatile } from "../testing";
import type { AiProfile } from "../types/ai-profile";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { Position } from "../types/position";
import { scoreAction } from "./action-scorer";
import { HARD_PROFILE, MEDIUM_PROFILE } from "./ai-profiles";

const registry = new Map(loadData().moves.map((move) => [move.id, move]));

function score(
  moveId: string,
  foe: Partial<PokemonInstance>,
  caster: Partial<PokemonInstance> = {},
  at: Position = FOE_TILE,
  profile: AiProfile = HARD_PROFILE,
): number {
  const { engine, state } = setupMove(moveId, { foe: { position: at, ...foe }, caster });
  return scoreAction(
    { kind: ActionKind.UseMove, pokemonId: "caster", moveId, targetPosition: at },
    state,
    registry,
    engine,
    profile,
  );
}

describe("the AI and the states that last", () => {
  it("salts fresh foes, Water types first, and nobody twice", () => {
    const salted = score("salt-cure", volatile(StatusType.Salted));
    const fresh = score("salt-cure", {});
    expect(fresh).toBeGreaterThan(salted);

    const water = { typeOverride: [PokemonType.Water] };
    const gainOnWater =
      score("salt-cure", water) - score("salt-cure", { ...water, ...volatile(StatusType.Salted) });
    expect(gainOnWater).toBeGreaterThan(fresh - salted);
  });

  it("weighs the salt it would lose on its former target", () => {
    const scoreWith = (former: Partial<PokemonInstance>) => {
      const { engine, state } = setupMove("salt-cure", {
        ally: { playerId: PlayerId.Player2, position: { x: 5, y: 5 }, ...former },
      });
      return scoreAction(
        {
          kind: ActionKind.UseMove,
          pokemonId: "caster",
          moveId: "salt-cure",
          targetPosition: FOE_TILE,
        },
        state,
        registry,
        engine,
        HARD_PROFILE,
      );
    };
    const saltedBy = (sourceId: string) => ({
      volatileStatuses: [{ type: StatusType.Salted, remainingTurns: -1, sourceId }],
    });
    const free = scoreWith({});
    expect(scoreWith(saltedBy("caster"))).toBeLessThan(free);
    expect(scoreWith({ ...saltedBy("caster"), currentHp: 40 })).toBeGreaterThan(
      scoreWith(saltedBy("caster")),
    );
    expect(scoreWith(saltedBy("somebody"))).toBeCloseTo(free);
  });

  it("sees nothing more than the blow in salting a Garde Magik it knows", () => {
    const known = { abilityId: "magic-guard", revealedAbility: true };
    expect(score("salt-cure", known)).toBeCloseTo(
      score("salt-cure", { ...known, ...volatile(StatusType.Salted) }),
    );
  });

  it("covers in syrup only who can still be slowed", () => {
    const at = { x: 4, y: 2 };
    const covered = score("syrup-bomb", volatile(StatusType.SyrupCovered), {}, at);
    const slowest = { statStages: { ...MockPokemon.base.statStages, [StatName.Speed]: -6 } };
    expect(score("syrup-bomb", {}, {}, at)).toBeGreaterThan(covered);
    expect(score("syrup-bomb", slowest, {}, at)).toBeCloseTo(covered);
  });

  it("lowers its guard before a harmless foe, less before a striker, not at the cost of its life", () => {
    const harmless = score("glaive-rush", { moveIds: ["toxic"] });
    const striker = { moveIds: ["earthquake"] };
    const againstStriker = score("glaive-rush", striker);
    expect(harmless).toBeGreaterThan(0);
    expect(againstStriker).toBeLessThan(harmless);
    expect(score("glaive-rush", striker, { currentHp: 60 })).toBeLessThan(0);
    expect(score("glaive-rush", { ...striker, currentHp: 1 }, { currentHp: 60 })).toBeGreaterThan(
      0,
    );
  });

  it.each(["disguise", "ice-face"])(
    "expects %s to save the foe it rushes only as far as the profile knows",
    (abilityId) => {
      const rush = (profile: AiProfile, foe: Partial<PokemonInstance>) => {
        const striker = { moveIds: ["earthquake"], maxHp: 20, currentHp: 20, ...foe };
        return score("glaive-rush", striker, { currentHp: 60 }, FOE_TILE, profile);
      };
      const seen = { abilityId, revealedAbility: true };

      expect(rush(MEDIUM_PROFILE, {})).toBeGreaterThan(0);
      expect(rush(MEDIUM_PROFILE, { abilityId })).toBe(rush(MEDIUM_PROFILE, {}));
      expect(rush(MEDIUM_PROFILE, seen)).toBeLessThan(rush(MEDIUM_PROFILE, {}));
      expect(rush(HARD_PROFILE, { abilityId })).toBe(rush(HARD_PROFILE, seen));
      expect(rush(HARD_PROFILE, seen)).toBeLessThan(rush(HARD_PROFILE, {}));
    },
  );
});
