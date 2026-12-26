import type { AdventureRegionId } from "@pokemon-tactic/data";
import { ALL_REGIONS, REGIONS, regionOf } from "../story/regions";
import { healTeam } from "./adventure-combat";
import type { AdventureSave, RegionPlace } from "./adventure-save";
import { hasFlag } from "./adventure-store";

/** Passer d'une région à l'autre sans repartir de zéro (plan 322) : équipe, PC, sac, argent et Pokédex suivent. */

/** Red a-t-il déjà joué ailleurs ? Une région de plus ne lui redemande pas son nom ni n'explique les combats. */
export function hasTravelled(save: AdventureSave): boolean {
  return save.leftRegions !== undefined;
}

export function hasLeft(save: AdventureSave, region: AdventureRegionId): boolean {
  return save.leftRegions?.[region] !== undefined;
}

/**
 * Où l'on peut partir de ce nœud : partout une fois la Ligue de la région gagnée, et, depuis la ville de
 * départ, vers une région déjà commencée.
 */
export function departuresAt(save: AdventureSave, nodeId: string): AdventureRegionId[] {
  const { id: here, story } = regionOf(save);
  const finished = nodeId === story.gateway && hasFlag(save, story.championFlag);
  return ALL_REGIONS.map(({ id }) => id).filter(
    (id) => id !== here && (finished || (nodeId === story.home && hasLeft(save, id))),
  );
}

/** Change de région : celle qu'on quitte attend dans l'état où on la laisse. L'équipe arrive soignée. */
export function travelToRegion(save: AdventureSave, region: AdventureRegionId): void {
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
  save.position = there.position;
  save.lastCenter = there.lastCenter;
  save.wilds = there.wilds ?? { wins: 0, gone: {} };
  save.visited = there.visited;
  save.wanderers = there.wanderers;
  healTeam(save);
}

function placeOf({ position, lastCenter, wilds, visited, wanderers }: RegionPlace): RegionPlace {
  return {
    position,
    lastCenter,
    visited,
    ...(wilds === undefined ? {} : { wilds }),
    ...(wanderers === undefined ? {} : { wanderers }),
  };
}
