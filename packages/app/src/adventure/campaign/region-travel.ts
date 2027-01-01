import type { AdventureRegionId } from "@pokemon-tactic/data";
import { ALL_REGIONS, REGIONS, regionOf } from "../story/regions";
import { healTeam } from "./adventure-combat";
import type { AdventureSave, RegionPlace } from "./adventure-save";
import { finishedRegionCount } from "./finished-regions";

/** Passer d'une région à l'autre sans repartir de zéro (plan 322) : équipe, PC, sac, argent et Pokédex suivent. */

/** Red a-t-il déjà joué ailleurs ? Une région de plus ne lui redemande pas son nom ni n'explique les combats. */
export function hasTravelled(save: AdventureSave): boolean {
  return save.leftRegions !== undefined;
}

export function hasLeft(save: AdventureSave, region: AdventureRegionId): boolean {
  return save.leftRegions?.[region] !== undefined;
}

/**
 * Où l'on peut partir de ce nœud : partout une fois une première Ligue gagnée, où qu'elle soit (decision-1401), depuis
 * la ville de départ de la région ou le lieu de sa Ligue.
 */
export function departuresAt(save: AdventureSave, nodeId: string): AdventureRegionId[] {
  const { id: here, story } = regionOf(save);
  if (finishedRegionCount(save) === 0 || (nodeId !== story.gateway && nodeId !== story.home)) {
    return [];
  }
  return ALL_REGIONS.map(({ id }) => id).filter((id) => id !== here);
}

/**
 * Change de région : celle qu'on quitte attend dans l'état où on la laisse. L'équipe arrive soignée, sauf si Red
 * passe la frontière par la carte, en `at`.
 */
export function travelToRegion(save: AdventureSave, region: AdventureRegionId, at?: string): void {
  const { home } = REGIONS[region].story;
  const {
    region: left,
    leftRegions: {
      [region]: there = { position: home, lastCenter: home, visited: [home] },
      ...others
    } = {},
  } = save;
  save.leftRegions = { ...others, [left]: placeOf(save) };
  save.region = region;
  save.position = at ?? there.position;
  save.lastCenter = there.lastCenter;
  save.wilds = there.wilds ?? { wins: 0, gone: {} };
  save.visited = there.visited;
  if (at === undefined) {
    healTeam(save);
  }
}

function placeOf({ position, lastCenter, wilds, visited }: RegionPlace): RegionPlace {
  return { position, lastCenter, visited, ...(wilds === undefined ? {} : { wilds }) };
}
