import { type WorldMapGraph, WorldMapUnlock } from "@pokemon-tactic/core";
import type { CombatSetup } from "../../app/screens";
import { type AdventureEncounter, buildAdventureCombat } from "../campaign/adventure-combat";
import { updateAdventure } from "../campaign/adventure-store";
import type { StoryEvent } from "./storyline";
import { moveWanderers } from "./wanderers";
import { recordCrossing, travelEvent } from "./wild-sightings";

/** Ce que la carte décide pendant un voyage, sans rien dessiner. */

/** Les trajets ignorent les verrous : ceux de la trame arrêtent Red en route (`arriveAt`). */
export const TRAVEL_UNLOCKS: ReadonlySet<WorldMapUnlock> = new Set(Object.values(WorldMapUnlock));

interface Arrival {
  readonly node: string;
  /** Le nœud suivant du trajet, `null` s'il s'arrête là. */
  readonly next: string | null;
  /** Là où finit le trajet. */
  readonly destination: string | null;
  /** Le joueur a déjà choisi ce qu'il vient faire là. */
  readonly actionChosen: boolean;
}

/** Red atteint un nœud : sa position s'écrit, puis ce qui l'y arrête, ou `null` s'il continue. */
export function arriveAt(
  graph: WorldMapGraph,
  { node, next, destination, actionChosen }: Arrival,
): StoryEvent | null {
  const save = updateAdventure((draft) => {
    draft.position = node;
    if (draft.visited?.includes(node) === false) {
      draft.visited.push(node);
    }
    if (next !== null) {
      recordCrossing(draft);
    }
    moveWanderers(draft, graph, { destination });
  });
  return travelEvent(save, node, next, actionChosen);
}

/** Red entre en combat là où la rencontre l'attend. */
export function enterCombat(
  encounter: AdventureEncounter,
  graph: WorldMapGraph,
): { mapUrl: string; setup: CombatSetup } {
  const save = updateAdventure((draft) => {
    draft.position = encounter.nodeId;
  });
  return buildAdventureCombat(save, encounter, graph.node(encounter.nodeId));
}
