import type { AdventureRegionId } from "@pokemon-tactic/data";
import { REGIONS } from "../story/regions";
import { meets } from "../story/storyline";
import type { AdventureSave } from "./adventure-save";
import { isOpen } from "./finished-regions";

/** Voler sur la carte (`decision-1403`) : un permis par région entre ses villes, un autre entre les régions. */

/** Le Pokémon qui porte Red au départ de chaque région : celui des jeux quand ils en imposent un. */
export const FLIGHT_BEARERS: Readonly<Record<AdventureRegionId, string>> = {
  kanto: "dragonite",
  johto: "skarmory",
  hoenn: "latios",
  sinnoh: "staraptor",
  unova: "braviary",
  kalos: "talonflame",
  alola: "charizard",
  galar: "corviknight",
  // Le taxi volant de Paldea est porté par des Tapatoès, absents du jeu ; Lestombaile transporte aussi des charges.
  paldea: "bombirdier",
};

/** Le permis de la région : il se gagne au badge qui y autorise Vol. */
export function canFlyWithin(save: AdventureSave, region: AdventureRegionId): boolean {
  return meets({ ...save, region }, REGIONS[region].story.flight);
}

/** Ce badge tout juste gagné est-il celui qui donne le permis de la région ? */
export function opensFlight(save: AdventureSave, badge: string): boolean {
  const before = { ...save, badges: save.badges.filter((each) => each !== badge) };
  return canFlyWithin(save, save.region) && !canFlyWithin(before, save.region);
}

/** Le permis international, après une première Ligue : toutes les régions s'ouvrent, commencées ou non. */
export function canFlyAbroad(save: AdventureSave): boolean {
  return isOpen(save, "worldFlight");
}

/** Red peut-il se poser dans cette ville ? Seulement là où il est déjà allé. */
export function canLandIn(save: AdventureSave, region: AdventureRegionId, town: string): boolean {
  if (!canFlyWithin(save, region)) {
    return false;
  }
  if (region === save.region) {
    return save.visited?.includes(town) === true;
  }
  return canFlyAbroad(save) && save.leftRegions?.[region]?.visited?.includes(town) === true;
}
