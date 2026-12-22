import { loadData } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { HeldItemId } from "../enums/held-item-id";
import { CASTER_TILE, FOE_TILE, setupMove } from "../testing";
import type { PokemonInstance } from "../types/pokemon-instance";
import { scoreAction } from "./action-scorer";
import { HARD_PROFILE } from "./ai-profiles";

const registry = new Map(loadData().moves.map((move) => [move.id, move]));

function score(
  moveId: string,
  caster: Partial<PokemonInstance>,
  foe: Partial<PokemonInstance>,
): number {
  const { engine, state } = setupMove(moveId, { caster, foe });
  return scoreAction(
    {
      kind: ActionKind.UseMove,
      pokemonId: "caster",
      moveId,
      targetPosition: moveId === "protect" ? CASTER_TILE : FOE_TILE,
    },
    state,
    registry,
    engine,
    HARD_PROFILE,
  );
}

describe("Abri, as the AI values it", () => {
  const dying = { currentHp: 5 };

  it("is played when a foe in reach can finish the user", () => {
    expect(score("protect", dying, { moveIds: ["earthquake"] })).toBeGreaterThan(0);
  });

  it("is refused in good health, or right after another shield", () => {
    expect(score("protect", {}, { moveIds: ["earthquake"] })).toBeLessThan(0);
    expect(
      score("protect", { ...dying, previousTurnMoveId: "protect" }, { moveIds: ["earthquake"] }),
    ).toBeLessThan(0);
  });

  it("is refused against an attack that cannot finish the user", () => {
    expect(
      score("protect", { ...dying, abilityId: "levitate" }, { moveIds: ["earthquake"] }),
    ).toBeLessThan(0);
    expect(score("protect", dying, { moveIds: ["false-swipe"] })).toBeLessThan(0);
  });
});

describe("contact retaliation, as the AI values it", () => {
  it("counts the drain that keeps the user standing", () => {
    const foe = { heldItemId: HeldItemId.RockyHelmet };
    const fatal = score("drain-punch", { currentHp: 20 }, foe);
    const survived = score("drain-punch", { currentHp: 60 }, foe);
    const inGoodHealth = score("drain-punch", {}, foe);

    expect(survived).toBe(inGoodHealth);
    expect(fatal).toBeLessThan(survived - 5);
  });
});
