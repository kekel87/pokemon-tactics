import {
  BattleEventType,
  Direction,
  Nature,
  PlayerController,
  PlayerId,
} from "@pokemon-tactic/core";
import { BATTLE_FORMS, loadData } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { createBattleFromPlacements, createDefaultBattleConfig } from "./BattleSetup";

function placed(speciesId: string) {
  const instanceId = `p1-${speciesId}`;
  const { engine, state } = createBattleFromPlacements({
    ...createDefaultBattleConfig(),
    teams: [
      {
        playerId: PlayerId.Player1,
        availablePokemonIds: [instanceId],
        controller: PlayerController.Human,
      },
    ],
    placements: [{ pokemonId: instanceId, position: { x: 1, y: 1 }, direction: Direction.South }],
    natureOverrides: { [instanceId]: Nature.Adamant },
    statSpreadOverrides: { [instanceId]: { attack: 32 } },
  });
  const pokemon = state.pokemon.get(instanceId);
  if (!pokemon) {
    throw new Error("not placed");
  }
  return { pokemon, events: engine.consumeStartupEvents() };
}

describe("BattleSetup: the forms taken in battle", () => {
  it("works them out with the nature and spread of the mon", () => {
    const { pokemon, events } = placed("wishiwashi");
    const [solo, school] = pokemon.battleForms ?? [];

    expect(solo?.definitionId).toBe("wishiwashi");
    // Base 20 and 140 at level 50, 32 points of spread, on the +10% of Rigide.
    expect(solo?.combatStats.attack).toBe(76);
    expect(school?.combatStats.attack).toBe(208);
    expect(pokemon.definitionId).toBe("wishiwashi-school");
    expect(pokemon.combatStats).toEqual(school?.combatStats);
    expect(events.some((event) => event.type === BattleEventType.FormChanged)).toBe(true);
  });

  it("gives none to the others", () => {
    expect(placed("snorlax").pokemon.battleForms).toBeUndefined();
  });

  it("knows a definition for each of them", () => {
    const known = new Set([...loadData().pokemon, ...loadData().forms].map(({ id }) => id));
    for (const [startId, formIds] of Object.entries(BATTLE_FORMS)) {
      expect([startId, ...formIds].filter((id) => !known.has(id))).toEqual([]);
    }
  });
});
