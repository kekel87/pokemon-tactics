import type {
  AdventureBattleOutcome,
  AdventureEncounter,
} from "../adventure/campaign/adventure-combat";
import type { AdventureSave } from "../adventure/campaign/adventure-save";
import { wildSightingAt, wildSightings } from "../adventure/story/wild-sightings";

/** L'issue d'un combat d'Aventure : une défaite sans dégât ni prise, sauf ce que `result` précise. */
export function outcomeOf(
  save: AdventureSave,
  encounter: AdventureEncounter,
  result: Partial<AdventureBattleOutcome>,
): AdventureBattleOutcome {
  return {
    encounter,
    won: false,
    fled: false,
    quit: false,
    playerHp: {},
    defeated: [],
    captured: [],
    bag: { ...save.bag },
    ...result,
  };
}

/** Le premier sauvage visible de la partie, et le combat qu'il propose. */
export function firstSighting(save: AdventureSave) {
  const sighting = wildSightings(save)[0];
  const foes = sighting === undefined ? null : wildSightingAt(save, sighting.node);
  if (sighting === undefined || foes === null) {
    throw new Error("no wild Pokémon in sight");
  }
  const encounter: AdventureEncounter = {
    kind: "wild",
    nodeId: sighting.node,
    foes,
    sighted: true,
  };
  return { ...sighting, foes, encounter };
}
