import { describe, expect, it } from "vitest";
import { HeldItemId } from "../enums/held-item-id";
import { MockPokemon } from "../testing";
import { isHeldItemLocked } from "./held-item-lock";

describe("isHeldItemLocked", () => {
  const giratina = MockPokemon.fresh(MockPokemon.base, {
    id: "giratina",
    lockedHeldItemIds: [HeldItemId.GriseousOrb],
  });
  const other = MockPokemon.fresh(MockPokemon.base, { id: "other" });

  it("locks an item to the species that keeps it, on either side", () => {
    expect(isHeldItemLocked(HeldItemId.GriseousOrb, giratina)).toBe(true);
    expect(isHeldItemLocked(HeldItemId.GriseousOrb, other, giratina)).toBe(true);
  });

  it("leaves other items and other species free", () => {
    expect(isHeldItemLocked(HeldItemId.Leftovers, giratina)).toBe(false);
    expect(isHeldItemLocked(HeldItemId.GriseousOrb, other)).toBe(false);
    expect(isHeldItemLocked(undefined, giratina)).toBe(false);
  });
});
