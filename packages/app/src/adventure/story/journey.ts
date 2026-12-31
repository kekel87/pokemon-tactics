import { type WorldMapGraph, WorldMapUnlock } from "@pokemon-tactic/core";
import type { CombatSetup } from "../../app/screens";
import { type AdventureEncounter, buildAdventureCombat } from "../campaign/adventure-combat";
import { updateAdventure } from "../campaign/adventure-store";
import type { StoryEvent } from "./storyline";
import { recordCrossing, travelEvent } from "./wild-sightings";

/** Ce que la carte décide pendant un voyage, sans rien dessiner. */

/** Les trajets ignorent les verrous : ceux de la trame arrêtent Red en route (`arriveAt`). */
export const TRAVEL_UNLOCKS: ReadonlySet<WorldMapUnlock> = new Set([
  WorldMapUnlock.Start,
  WorldMapUnlock.Surf,
]);

/** Red atteint `node` : sa position s'écrit, puis ce qui l'y arrête, ou `null` s'il continue. */
export function arriveAt(
  node: string,
  next: string | null,
  actionChosen: boolean,
): StoryEvent | null {
  const save = updateAdventure((draft) => {
    draft.position = node;
    if (draft.visited?.includes(node) === false) {
      draft.visited.push(node);
    }
    if (next !== null) {
      recordCrossing(draft);
    }
  });
  return travelEvent(save, node, next, actionChosen);
}

/** À partir de cette part de nuit sur la carte, le combat se joue de nuit. */
const NIGHT_BATTLES_FROM = 0.5;

/** Red entre en combat là où la rencontre l'attend, à l'heure qu'il est sur la carte. */
export function enterCombat(
  encounter: AdventureEncounter,
  graph: WorldMapGraph,
  night: number,
): { mapUrl: string; setup: CombatSetup } {
  const save = updateAdventure((draft) => {
    draft.position = encounter.nodeId;
  });
  const { mapUrl, setup } = buildAdventureCombat(save, encounter, graph.node(encounter.nodeId));
  return { mapUrl, setup: { ...setup, moment: night >= NIGHT_BATTLES_FROM ? "night" : "day" } };
}
