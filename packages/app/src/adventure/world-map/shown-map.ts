import { type WorldMap, WorldMapUnlock } from "@pokemon-tactic/core";
import { AdventureRegionId } from "@pokemon-tactic/data";
import type { AdventureSave } from "../campaign/adventure-save";
import { hasLeft, travelToRegion } from "../campaign/region-travel";
import { REGIONS } from "../story/regions";
import { lockedNodes } from "../story/storyline";
import {
  isInJapan,
  JAPAN_REGIONS,
  type JapanRegionId,
  japanLook,
  joinJapan,
  type NeighbourNode,
} from "./japan-map";
import { REGION_MAP_LOOKS, type RegionMapLook } from "./region-map-look";

/** Ce que l'écran dessine : la carte de la région, ou le Japon entier autour d'elle. */
export interface ShownMap {
  readonly map: WorldMap;
  readonly look: RegionMapLook;
  readonly neighbours: ReadonlyMap<string, NeighbourNode>;
  readonly placeId: (place: { region: AdventureRegionId; id: string }) => string;
}

/** Ce que Red atteint dans une région où il revient, de là où il l'a quittée. */
function openPlacesOf(save: AdventureSave, region: JapanRegionId, map: WorldMap): Set<string> {
  const there = structuredClone(save);
  travelToRegion(there, region);
  const closed = lockedNodes(there, map.edges);
  return new Set(map.nodes.map(({ id }) => id).filter((id) => !closed.has(id)));
}

export async function loadShownMap(save: AdventureSave): Promise<ShownMap> {
  const { region: here } = save;
  if (!isInJapan(here)) {
    return {
      map: await REGIONS[here].loadWorldMap(),
      look: REGION_MAP_LOOKS[here],
      neighbours: new Map(),
      placeId: ({ id }) => id,
    };
  }
  const [kanto, johto, hoenn, sinnoh] = await Promise.all([
    REGIONS[AdventureRegionId.Kanto].loadWorldMap(),
    REGIONS[AdventureRegionId.Johto].loadWorldMap(),
    REGIONS[AdventureRegionId.Hoenn].loadWorldMap(),
    REGIONS[AdventureRegionId.Sinnoh].loadWorldMap(),
  ]);
  const maps = { kanto, johto, hoenn, sinnoh };
  const openPlaces = new Map(
    JAPAN_REGIONS.filter((region) => region !== here && hasLeft(save, region)).map((region) => [
      region,
      openPlacesOf(save, region, maps[region]),
    ]),
  );
  return { ...joinJapan(here, maps, openPlaces), look: japanLook(REGION_MAP_LOOKS) };
}

/** Les lieux voisins que Red ne peut pas rejoindre d'ici : `locked` sont ceux de sa région encore fermés. */
export function closedNeighbours(
  { map, neighbours }: ShownMap,
  locked: ReadonlySet<string>,
): string[] {
  const reached = new Set(
    map.nodes.map(({ id }) => id).filter((id) => !(neighbours.has(id) || locked.has(id))),
  );
  const open = map.edges.filter(
    ({ unlock, from, to }) =>
      unlock !== WorldMapUnlock.Elsewhere && !(locked.has(from) || locked.has(to)),
  );
  for (let before = 0; before !== reached.size; ) {
    before = reached.size;
    for (const { from, to } of open) {
      if (reached.has(from) || reached.has(to)) {
        reached.add(from).add(to);
      }
    }
  }
  return [...neighbours.keys()].filter((id) => !reached.has(id));
}
