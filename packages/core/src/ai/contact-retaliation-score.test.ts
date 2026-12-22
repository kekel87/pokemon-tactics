import { loadData } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { HeldItemId } from "../enums/held-item-id";
import { FOE_TILE, setupMove } from "../testing";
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
      targetPosition: FOE_TILE,
    },
    state,
    registry,
    engine,
    HARD_PROFILE,
  );
}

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
