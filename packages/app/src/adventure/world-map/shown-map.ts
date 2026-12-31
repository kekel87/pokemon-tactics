import type { WorldMap } from "@pokemon-tactic/core";
import { AdventureRegionId } from "@pokemon-tactic/data";
import { REGIONS } from "../story/regions";
import { isInJapan, japanLook, joinJapan, type NeighbourNode } from "./japan-map";
import { REGION_MAP_LOOKS, type RegionMapLook } from "./region-map-look";

/** Ce que l'écran dessine : la carte de la région, ou le Japon entier autour d'elle. */
export interface ShownMap {
  readonly map: WorldMap;
  readonly look: RegionMapLook;
  readonly neighbours: ReadonlyMap<string, NeighbourNode>;
}

export async function loadShownMap(region: AdventureRegionId): Promise<ShownMap> {
  if (!isInJapan(region)) {
    return {
      map: await REGIONS[region].loadWorldMap(),
      look: REGION_MAP_LOOKS[region],
      neighbours: new Map(),
    };
  }
  const [kanto, johto, hoenn, sinnoh] = await Promise.all([
    REGIONS[AdventureRegionId.Kanto].loadWorldMap(),
    REGIONS[AdventureRegionId.Johto].loadWorldMap(),
    REGIONS[AdventureRegionId.Hoenn].loadWorldMap(),
    REGIONS[AdventureRegionId.Sinnoh].loadWorldMap(),
  ]);
  return {
    ...joinJapan(region, { kanto, johto, hoenn, sinnoh }),
    look: japanLook(REGION_MAP_LOOKS),
  };
}
