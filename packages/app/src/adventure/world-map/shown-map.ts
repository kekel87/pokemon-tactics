import { type WorldMap, WorldMapUnlock } from "@pokemon-tactic/core";
import type { AdventureRegionId } from "@pokemon-tactic/data";
import type { AdventureSave } from "../campaign/adventure-save";
import { hasLeft, travelToRegion } from "../campaign/region-travel";
import { REGIONS } from "../story/regions";
import { lockedNodes } from "../story/storyline";
import { ALOLA, EUROPE, JAPAN, type MapZone, UNOVA, zoneOf } from "./map-zones";
import { REGION_MAP_LOOKS } from "./region-map-look";
import { joinZone, type NeighbourNode, type ZoneDecor, type ZoneLook, zoneLook } from "./zone-map";

/** Ce que l'écran dessine : la zone entière de la région où est Red. */
export interface ShownMap {
  readonly zone: MapZone;
  readonly map: WorldMap;
  readonly look: ZoneLook;
  readonly neighbours: ReadonlyMap<string, NeighbourNode>;
  readonly placeId: (place: { region: AdventureRegionId; id: string }) => string;
}

/** Ce que Red atteint dans une région où il revient, de là où il l'a quittée. */
function openPlacesOf(save: AdventureSave, region: AdventureRegionId, map: WorldMap): Set<string> {
  const there = structuredClone(save);
  travelToRegion(there, region);
  const closed = lockedNodes(there, map.edges);
  return new Set(map.nodes.map(({ id }) => id).filter((id) => !closed.has(id)));
}

const NO_DECOR: ZoneDecor = { forests: [], links: [] };

/** Chargés avec leur zone seulement. */
const ZONE_DECORS: ReadonlyMap<MapZone, () => Promise<ZoneDecor>> = new Map([
  [
    JAPAN,
    async () => {
      const [{ JAPAN_FORESTS }, { JAPAN_LINKS }] = await Promise.all([
        import("./japan-forests"),
        import("./japan-links"),
      ]);
      return { forests: JAPAN_FORESTS, links: JAPAN_LINKS };
    },
  ],
  [
    EUROPE,
    async () => {
      const [{ EUROPE_FORESTS }, { EUROPE_LINKS }] = await Promise.all([
        import("./europe-forests"),
        import("./europe-links"),
      ]);
      return { forests: EUROPE_FORESTS, links: EUROPE_LINKS };
    },
  ],
  [UNOVA, async () => ({ forests: (await import("./unova-forests")).UNOVA_FORESTS, links: [] })],
  [ALOLA, async () => NO_DECOR],
]);

export async function loadShownMap(save: AdventureSave): Promise<ShownMap> {
  const { region: here } = save;
  const zone = zoneOf(here);
  const [decor, ...loaded] = await Promise.all([
    ZONE_DECORS.get(zone)?.() ?? NO_DECOR,
    ...[...zone.corners.keys()].map(
      async (region) => [region, await REGIONS[region].loadWorldMap()] as const,
    ),
  ]);
  const maps = new Map(loaded);
  const openPlaces = new Map(
    loaded
      .filter(([region]) => region !== here && hasLeft(save, region))
      .map(([region, map]) => [region, openPlacesOf(save, region, map)]),
  );
  return {
    zone,
    ...joinZone(zone, here, maps, decor, openPlaces),
    look: zoneLook(zone, maps, REGION_MAP_LOOKS),
  };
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
