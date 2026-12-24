import type {
  AdventureBattleOutcome,
  AdventureEncounter,
} from "../adventure/campaign/adventure-combat";
import { requireAdventure } from "../adventure/campaign/adventure-store";

/** Le résultat d'un combat d'Aventure : une victoire sans perte ni gain, que `changes` précise. */
export function adventureOutcome(
  encounter: AdventureEncounter,
  changes: Partial<AdventureBattleOutcome> = {},
): AdventureBattleOutcome {
  return {
    encounter,
    won: true,
    fled: false,
    quit: false,
    playerHp: {},
    defeated: [],
    captured: [],
    bag: { ...requireAdventure().bag },
    ...changes,
  };
}
