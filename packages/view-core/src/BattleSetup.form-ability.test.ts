import { Direction, HeldItemId, PlayerController, PlayerId } from "@pokemon-tactic/core";
import { describe, expect, it } from "vitest";
import { createBattleFromPlacements, createDefaultBattleConfig } from "./BattleSetup";

function abilityInBattle(speciesId: string, abilityId: string, heldItemId?: HeldItemId) {
  const instanceId = `p1-${speciesId}`;
  const { state } = createBattleFromPlacements({
    ...createDefaultBattleConfig(),
    teams: [
      {
        playerId: PlayerId.Player1,
        availablePokemonIds: [instanceId],
        controller: PlayerController.Human,
      },
    ],
    placements: [{ pokemonId: instanceId, position: { x: 1, y: 1 }, direction: Direction.South }],
    abilityOverrides: { [instanceId]: abilityId },
    heldItemOverrides: heldItemId === undefined ? {} : { [instanceId]: heldItemId },
  });
  return state.pokemon.get(instanceId)?.abilityId;
}

describe("BattleSetup: the ability of a form", () => {
  it("Giratina holding the Griseous Orb gets Lévitation, not the Pression chosen in the team", () => {
    expect(abilityInBattle("giratina", "pressure", HeldItemId.GriseousOrb)).toBe("levitate");
  });

  it.each([
    [HeldItemId.WellspringMask, "water-absorb"],
    [HeldItemId.HearthflameMask, "mold-breaker"],
    [HeldItemId.CornerstoneMask, "sturdy"],
  ])("Ogerpon wearing %s gets %s", (mask, abilityId) => {
    expect(abilityInBattle("ogerpon", "defiant", mask)).toBe(abilityId);
  });

  it("keeps the chosen ability without the orb", () => {
    expect(abilityInBattle("giratina", "pressure")).toBe("pressure");
  });
});
