import type {
  AdventureBattleOutcome,
  AdventureEncounter,
} from "../adventure/campaign/adventure-combat";
import type { AdventureSave } from "../adventure/campaign/adventure-save";
import { requireAdventure } from "../adventure/campaign/adventure-store";
import { wildSightingAt, wildSightings } from "../adventure/story/wild-sightings";

/**
 * Le résultat d'un combat d'Aventure : une victoire sans perte ni gain, que `changes` précise. `save` :
 * la partie dont le sac revient intact, celle en cours par défaut.
 */
export function adventureOutcome(
  encounter: AdventureEncounter,
  changes: Partial<AdventureBattleOutcome> = {},
  save: AdventureSave = requireAdventure(),
): AdventureBattleOutcome {
  return {
    encounter,
    won: true,
    fled: false,
    quit: false,
    playerHp: {},
    defeated: [],
    captured: [],
    bag: { ...save.bag },
    ...changes,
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
