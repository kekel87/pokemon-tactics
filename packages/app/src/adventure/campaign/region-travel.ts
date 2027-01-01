import type { AdventureRegionId } from "@pokemon-tactic/data";
import { REGIONS } from "../story/regions";
import { healTeam } from "./adventure-combat";
import type { AdventureSave, RegionPlace } from "./adventure-save";

/** Passer d'une région à l'autre sans repartir de zéro (plan 322) : équipe, PC, sac, argent et Pokédex suivent. */

/** Red a-t-il déjà joué ailleurs ? Une région de plus ne lui redemande pas son nom ni n'explique les combats. */
export function hasTravelled(save: AdventureSave): boolean {
  return save.leftRegions !== undefined;
}

export function hasLeft(save: AdventureSave, region: AdventureRegionId): boolean {
  return save.leftRegions?.[region] !== undefined;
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
