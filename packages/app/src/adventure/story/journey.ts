import { findWorldMapPath, type WorldMapGraph, WorldMapUnlock } from "@pokemon-tactic/core";
import type { CombatSetup } from "../../app/screens";
import { type AdventureEncounter, buildAdventureCombat } from "../campaign/adventure-combat";
import type { AdventureSave } from "../campaign/adventure-save";
import { updateAdventure } from "../campaign/adventure-store";
import { lockBetween, type StoryEvent, villainsHold } from "./storyline";
import { moveWanderers } from "./wanderers";
import { recordCrossing, travelEvent } from "./wild-sightings";

/** Ce que la carte décide pendant un voyage, sans rien dessiner. */

/** Les trajets ignorent les verrous : ceux de la trame arrêtent Red en route (`arriveAt`). */
export const TRAVEL_UNLOCKS: ReadonlySet<WorldMapUnlock> = new Set(Object.values(WorldMapUnlock));

/** Des méchants barrent la route à ce nombre d'étapes ou moins : Red va les voir plutôt que de faire un détour. */
const ROADBLOCK_SIGHT = 3;

/** Le camp qui barre tout près le plus court chemin de `from` à `target`, ou `null` : de plus loin, on le contourne. */
export function roadblockAhead(
  save: AdventureSave,
  graph: WorldMapGraph,
  from: string,
  target: string,
): string | null {
  const isOpen = (start: string, end: string): boolean =>
    villainsHold(save, start, end) || lockBetween(save, start, end) === null;
  const path = findWorldMapPath(graph, from, target, TRAVEL_UNLOCKS, isOpen) ?? [];
  const nodes = [from, ...path.map(({ to }) => to)];
  const camp = nodes.findIndex((node, index) => villainsHold(save, node, nodes[index + 1] ?? ""));
  return camp < 0 || camp > ROADBLOCK_SIGHT ? null : (nodes[camp] ?? null);
}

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
