import { HeldItemId } from "@pokemon-tactic/core";
import { describe, expect, it } from "vitest";
import { getBattleAbility } from "./battle-ability";

describe("getBattleAbility", () => {
  it.each(["pressure", "telepathy"])(
    "Giratina's %s gives way to Lévitation under the orb",
    (id) => {
      expect(getBattleAbility("giratina", HeldItemId.GriseousOrb, id)).toBe("levitate");
      expect(getBattleAbility("giratina", HeldItemId.Leftovers, id)).toBe(id);
      expect(getBattleAbility("giratina", undefined, id)).toBe(id);
    },
  );

  it("keeps the ability a form shares with its species", () => {
    expect(getBattleAbility("arceus", HeldItemId.FlamePlate, "multitype")).toBe("multitype");
  });

  it("leaves a Pokémon without an item form alone, whatever its ability", () => {
    expect(getBattleAbility("flareon", HeldItemId.GriseousOrb, "levitate")).toBe("levitate");
  });
});
