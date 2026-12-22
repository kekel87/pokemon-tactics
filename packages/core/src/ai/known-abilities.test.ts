import { loadData } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { HeldItemId } from "../enums/held-item-id";
import { PokemonType } from "../enums/pokemon-type";
import { ALLY_TILE, FOE_TILE, setupMove } from "../testing";
import type { AiProfile } from "../types/ai-profile";
import type { PokemonInstance } from "../types/pokemon-instance";
import { scoreAction } from "./action-scorer";
import { HARD_PROFILE, MEDIUM_PROFILE } from "./ai-profiles";

const MOVES = new Map(loadData().moves.map((move) => [move.id, move]));

interface Case {
  caster?: Partial<PokemonInstance>;
  foe?: Partial<PokemonInstance>;
  ally?: Partial<PokemonInstance>;
  profile?: AiProfile;
}

function score(moveId: string, { profile = HARD_PROFILE, ...board }: Case = {}): number {
  const { engine, state } = setupMove(moveId, board);
  return scoreAction(
    { kind: ActionKind.UseMove, pokemonId: "caster", moveId, targetPosition: FOE_TILE },
    state,
    MOVES,
    engine,
    profile,
  );
}

describe("the AI and abilities that waste a move", () => {
  it.each([
    ["Herbivore", "razor-leaf", { abilityId: "sap-sipper" }],
    ["Absorbe-Eau", "water-gun", { abilityId: "water-absorb" }],
    ["Miroir Magik", "toxic", { abilityId: "magic-bounce" }],
    ["Garde Mystik", "tackle", { abilityId: "wonder-guard" }],
  ])("doesn't play into %s", (_label, moveId, foe) => {
    expect(score(moveId)).toBeGreaterThan(0);
    expect(score(moveId, { foe })).toBeLessThan(0);
  });

  it("still plays a super-effective hit into Garde Mystik", () => {
    const foe = { abilityId: "wonder-guard", typeOverride: [PokemonType.Ghost] };

    expect(score("shadow-ball", { foe })).toBeGreaterThan(0);
  });

  it("only knows an unrevealed ability on Difficile", () => {
    const hidden = { abilityId: "sap-sipper" };
    const revealed = { ...hidden, revealedAbility: true };

    expect(score("razor-leaf", { foe: hidden, profile: MEDIUM_PROFILE })).toBeGreaterThan(0);
    expect(score("razor-leaf", { foe: revealed, profile: MEDIUM_PROFILE })).toBeLessThan(0);
  });

  it("leaves the target untouched while it thinks", () => {
    const { engine, state } = setupMove("water-gun", {
      foe: { abilityId: "water-absorb", currentHp: 100 },
    });

    expect(engine.isMoveWastedByAbility("caster", "water-gun", "foe")).toBe(true);
    expect(state.pokemon.get("foe")?.currentHp).toBe(100);
  });
});

describe("the AI and an ally in its zone", () => {
  it("doesn't mind hitting a Télépathe ally", () => {
    const ally = { position: ALLY_TILE };

    expect(score("earthquake", { ally: { ...ally, abilityId: "telepathy" } })).toBeGreaterThan(
      score("earthquake", { ally }),
    );
  });
});

describe("the AI and the cost of contact", () => {
  it.each([
    ["Peau Dure", { abilityId: "rough-skin" }],
    ["Casque Brut", { heldItemId: HeldItemId.RockyHelmet }],
  ])("values a contact move less against %s", (_label, foe) => {
    expect(score("tackle", { foe })).toBeLessThan(score("tackle"));
    expect(score("tackle", { foe, caster: { abilityId: "magic-guard" } })).toBe(
      score("tackle", { caster: { abilityId: "magic-guard" } }),
    );
    expect(score("water-gun", { foe })).toBe(score("water-gun"));
  });
});

describe("the AI and Farceur", () => {
  it("counts the cheaper status move", () => {
    expect(score("toxic", { caster: { abilityId: "prankster" } })).toBeGreaterThan(score("toxic"));
  });
});
