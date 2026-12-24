import { afterEach, describe, expect, it, vi } from "vitest";
import { HeldItemId } from "../../enums/held-item-id";
import { StatusType } from "../../enums/status-type";
import { playMove } from "../../testing";
import type { PokemonInstance } from "../../types/pokemon-instance";

/** Does the foe flinch once hit, every roll going the way of its attacker? */
function flinches(
  moveId: string,
  caster: Partial<PokemonInstance>,
  foe: Partial<PokemonInstance>,
): boolean {
  vi.spyOn(Math, "random").mockReturnValue(0);
  const played = playMove(moveId, { caster, foe });
  return played.foe.volatileStatuses.some(({ type }) => type === StatusType.Flinch);
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("who never flinches", () => {
  it.each([
    ["Bluff", "fake-out", {}],
    ["Tête de Fer", "iron-head", {}],
    ["Roche Royale", "scratch", { heldItemId: HeldItemId.KingsRock }],
    ["Puanteur", "scratch", { abilityId: "stench" }],
  ])("%s doesn't scare a holder of Attention", (_label, moveId, caster) => {
    expect(flinches(moveId, caster, {})).toBe(true);
    expect(flinches(moveId, caster, { abilityId: "inner-focus" })).toBe(false);
  });

  it("scares a holder of Attention through Brise Moule", () => {
    const foe = { abilityId: "inner-focus" };

    expect(flinches("fake-out", { abilityId: "mold-breaker" }, foe)).toBe(true);
    expect(
      flinches("scratch", { abilityId: "mold-breaker", heldItemId: HeldItemId.KingsRock }, foe),
    ).toBe(true);
  });

  it.each([
    ["Écran Poudre", { abilityId: "shield-dust" }],
    ["Cape Obscure", { heldItemId: HeldItemId.CovertCloak }],
  ])("%s keeps off the fear of Roche Royale and Puanteur", (_label, foe) => {
    expect(flinches("scratch", { heldItemId: HeldItemId.KingsRock }, foe)).toBe(false);
    expect(flinches("scratch", { abilityId: "stench" }, foe)).toBe(false);
  });
});
