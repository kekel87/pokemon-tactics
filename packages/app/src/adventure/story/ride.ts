import { BICYCLE, type MountSpecies } from "@pokemon-tactic/data";
import type { AdventureSave } from "../campaign/adventure-save";
import { updateAdventure } from "../campaign/adventure-store";
import { ALL_REGIONS, REGIONS } from "./regions";
import type { StoryKey } from "./story-text";
import { hasKeyItem, meets } from "./storyline";

/** Rouler sur la carte (plan 336) : une bicyclette ou une monture reçue quelque part sert dans toutes les régions. */

export type Ride = "bicycle" | MountSpecies;

/** Ce qui fait rouler Red : la monture de la région, sinon la Bicyclette, sinon une monture reçue ailleurs. */
export function rideOf(save: AdventureSave): Ride | null {
  const mountFrom = ({ story: { mount } }: (typeof ALL_REGIONS)[number]) =>
    mount !== undefined && meets(save, mount.when) ? mount.species : null;
  const local = mountFrom(REGIONS[save.region]);
  if (local !== null) {
    return local;
  }
  if (hasKeyItem(save, BICYCLE)) {
    return "bicycle";
  }
  return ALL_REGIONS.map(mountFrom).find((species) => species !== null) ?? null;
}

/** Le bouton de la carte : ce qu'il va faire. */
export function rideActionLabel(save: AdventureSave): StoryKey | null {
  const ride = rideOf(save);
  if (ride === null) {
    return null;
  }
  const kind = ride === "bicycle" ? "bicycle" : "mount";
  return save.riding === true ? `ride.${kind}.off` : `ride.${kind}.on`;
}

/** Comment Red se déplace en ce moment : le dessin du bouton de la carte. */
export function movesBy(save: AdventureSave): Ride | "foot" {
  return (save.riding === true ? rideOf(save) : null) ?? "foot";
}

/** Monte ou descend, même en chemin ; faux si Red n'a rien pour rouler. */
export function toggleRide(save: AdventureSave): boolean {
  if (rideOf(save) === null) {
    return false;
  }
  updateAdventure((draft) => {
    draft.riding = draft.riding !== true;
  });
  return true;
}

/** Red roule-t-il d'une étape à l'autre ? Seulement là où il est déjà passé à pied. */
export function ridesBetween({ riding, visited = [] }: AdventureSave, from: string, to: string) {
  return riding === true && visited.includes(from) && visited.includes(to);
}

/** Les étapes d'une partie d'avant le vélo : tout ce que la trame lui a ouvert compte comme parcouru. */
export function settleVisited(nodes: readonly string[], locked: ReadonlySet<string>): void {
  updateAdventure((draft) => {
    draft.visited ??= nodes.filter((node) => !locked.has(node));
  });
}
