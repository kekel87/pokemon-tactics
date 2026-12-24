import { afterEach, describe, expect, it, vi } from "vitest";
import { DefensiveKind } from "../../enums/defensive-kind";
import { HeldItemId } from "../../enums/held-item-id";
import { damageTo, playMove } from "../../testing";
import type { PokemonInstance } from "../../types/pokemon-instance";

describe("Tout ou Rien against what leaves 1 HP", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([
    ["Ténacité", { activeDefense: { kind: DefensiveKind.Endure, appliedAtAction: 0 } }],
    ["Fermeté", { abilityId: "sturdy" }],
    ["Ceinture Force", { heldItemId: HeldItemId.FocusSash }],
    ["Bandeau", { heldItemId: HeldItemId.FocusBand }],
  ])("leaves 1 HP to a target under %s, and still costs the user its life", (_name, foe) => {
    vi.spyOn(Math, "random").mockReturnValue(0.05);
    const battle = playMove("final-gambit", {
      caster: { currentHp: 400 },
      foe: { currentHp: 100, maxHp: 100, ...foe },
    });
    expect(battle.foe.currentHp).toBe(1);
    expect(battle.caster.currentHp).toBe(0);
    expect(damageTo(battle.events, "foe")).toBe(99);
  });

  it("uses Ceinture Force up, and gets past it below full HP", () => {
    const heldItemId = HeldItemId.FocusSash;
    const after = (foe: Partial<PokemonInstance>) =>
      playMove("final-gambit", { caster: { currentHp: 400 }, foe: { heldItemId, ...foe } }).foe;
    expect(after({ currentHp: 100, maxHp: 100 }).heldItemId).toBeUndefined();
    expect(after({ currentHp: 99, maxHp: 100 }).currentHp).toBe(0);
  });
});
