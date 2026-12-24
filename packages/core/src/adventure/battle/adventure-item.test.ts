import { describe, expect, it } from "vitest";
import { ADVENTURE_ITEMS, AdventureItemId, isAdventureItemId } from "./adventure-item";
import { AdventureItemEffectKind } from "./adventure-item-effect-kind";

describe("adventure items", () => {
  it("recognizes the bag's item ids only", () => {
    expect(isAdventureItemId(AdventureItemId.Potion)).toBe(true);
    expect(isAdventureItemId("hm-cut")).toBe(false);
    expect(isAdventureItemId("toString")).toBe(false);
  });

  it("describes every item under its own id", () => {
    for (const id of Object.values(AdventureItemId)) {
      expect(ADVENTURE_ITEMS[id].id).toBe(id);
    }
  });

  it("ranks the balls from Poké Ball to Master Ball", () => {
    const bonus = (id: AdventureItemId): number => {
      const effect = ADVENTURE_ITEMS[id].effect;
      return effect.kind === AdventureItemEffectKind.Ball ? effect.ballBonus : 0;
    };
    expect(bonus(AdventureItemId.PokeBall)).toBeLessThan(bonus(AdventureItemId.GreatBall));
    expect(bonus(AdventureItemId.GreatBall)).toBeLessThan(bonus(AdventureItemId.UltraBall));
    expect(bonus(AdventureItemId.UltraBall)).toBeLessThan(bonus(AdventureItemId.MasterBall));
  });
});
