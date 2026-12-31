import {
  type WorldMap,
  type WorldMapEdge,
  type WorldMapNode,
  type WorldMapPoint,
  WorldMapUnlock,
} from "@pokemon-tactic/core";
import { AdventureRegionId } from "@pokemon-tactic/data";
import { JAPAN_FORESTS } from "./japan-forests";
import { JAPAN_LINKS } from "./japan-links";
import { JAPAN_ATLAS, type RegionMapLook } from "./region-map-look";

/** Pixels de carte par pixel du prototype, donc du fond du Japon. */
export const WORLD_MAP_SCALE = 2;

/** Le Japon du prototype, en pixels de prototype ; `build/layers` a cette taille. */
export const JAPAN_ZONE = { width: 2850, height: 3195 } as const;

/** Le coin de chaque région dans cette zone, en pixels de prototype : le cadre de `scripts/world-map-frame.ts`. */
export const JAPAN_CORNERS = {
  [AdventureRegionId.Kanto]: { x: 1150, y: 1400 },
  [AdventureRegionId.Johto]: { x: 550, y: 1450 },
  [AdventureRegionId.Hoenn]: { x: 0, y: 2075 },
  [AdventureRegionId.Sinnoh]: { x: 1550, y: 0 },
} as const;

export type JapanRegionId = keyof typeof JAPAN_CORNERS;

export const JAPAN_REGIONS = [
  AdventureRegionId.Kanto,
  AdventureRegionId.Johto,
  AdventureRegionId.Hoenn,
  AdventureRegionId.Sinnoh,
] as const satisfies readonly JapanRegionId[];

export const isInJapan = (region: AdventureRegionId): region is JapanRegionId =>
  region in JAPAN_CORNERS;

/** Un nœud d'une région voisine de celle où est Red. */
export interface NeighbourNode {
  readonly region: JapanRegionId;
  /** Son id dans la carte de sa région. */
  readonly id: string;
}

/** Les quatre régions en une carte. Celle où est Red garde ses ids, les autres sont préfixées (`johto:route-29`). */
export interface JapanMap {
  readonly map: WorldMap;
  readonly neighbours: ReadonlyMap<string, NeighbourNode>;
  /** L'id sur cette carte d'un lieu nommé par sa région : celui de son jumeau, s'il est partagé. */
  readonly placeId: (place: { region: AdventureRegionId; id: string }) => string;
}

const lengthOf = (points: readonly WorldMapPoint[]): number =>
  points.reduce((total, [x, y], index) => {
    const [fromX, fromY] = points[index - 1] ?? [x, y];
    return total + Math.hypot(x - fromX, y - fromY);
  }, 0);

type Shift = (point: WorldMapPoint) => WorldMapPoint;

const shiftOf = (region: JapanRegionId): { x: number; y: number } => ({
  x: JAPAN_CORNERS[region].x * WORLD_MAP_SCALE,
  y: JAPAN_CORNERS[region].y * WORLD_MAP_SCALE,
});

function shiftEdge(edge: WorldMapEdge, shift: Shift, idOf: (id: string) => string): WorldMapEdge {
  return {
    ...edge,
    from: idOf(edge.from),
    to: idOf(edge.to),
    points: edge.points.map(shift),
    ...(edge.deck === undefined ? {} : { deck: edge.deck.map(shift) }),
    ...(edge.landings === undefined
      ? {}
      : { landings: edge.landings.map((landing) => landing.map(shift)) }),
  };
}

/** Deux régions dessinent le même lieu (le Plateau Indigo, vu de Kanto et de Johto) : écart toléré, en pixels de carte. */
const TWIN_DISTANCE = 8;

/** Les lieux que Red peut atteindre dans chaque région voisine déjà commencée, par leur id de région. */
export type OpenPlaces = ReadonlyMap<JapanRegionId, ReadonlySet<string>>;

/** L'id d'un lieu sur la carte du Japon vue d'une région. */
export const japanId = (
  here: AdventureRegionId,
  { region, id }: { region: AdventureRegionId; id: string },
): string => (region === here ? id : `${region}:${id}`);

/** La taille des arbres des régions. */
const FOREST_TREE_SCALE = 1.366;

/**
 * Assemble les cartes. Un lieu que deux régions partagent n'est gardé qu'une fois ; un arbre n'est gardé que
 * par la première région dont le cadre le contient, sinon les bois des bords seraient deux fois plus denses.
 */
export function joinJapan(
  here: JapanRegionId,
  maps: Readonly<Record<JapanRegionId, WorldMap>>,
  openPlaces: OpenPlaces,
): JapanMap {
  const order = [here, ...JAPAN_REGIONS.filter((region) => region !== here)];
  const nodes: WorldMapNode[] = [];
  const edges: WorldMapEdge[] = [];
  const trees: WorldMap["trees"][number][] = [];
  const neighbours = new Map<string, NeighbourNode>();
  const twinIds = new Map<string, string>();
  const kept: { readonly rawId: string; readonly node: WorldMapNode }[] = [];
  const frames: { left: number; top: number; right: number; bottom: number }[] = [];
  for (const region of order) {
    const map = maps[region];
    const corner = shiftOf(region);
    const shift: Shift = ([x, y]) => [x + corner.x, y + corner.y];
    const ids = new Map<string, string>();
    const twins = new Set<string>();
    const known = [...kept];
    for (const node of map.nodes) {
      const [x, y] = shift([node.x, node.y]);
      const twin = known.find(
        (other) =>
          other.rawId === node.id && Math.hypot(other.node.x - x, other.node.y - y) < TWIN_DISTANCE,
      );
      if (twin !== undefined) {
        ids.set(node.id, twin.node.id);
        twins.add(node.id);
        twinIds.set(japanId(here, { region, id: node.id }), twin.node.id);
        continue;
      }
      const id = japanId(here, { region, id: node.id });
      const moved = { ...node, id, x, y };
      ids.set(node.id, id);
      nodes.push(moved);
      kept.push({ rawId: node.id, node: moved });
      if (region !== here) {
        neighbours.set(id, { region, id: node.id });
      }
    }
    for (const edge of map.edges) {
      if (!(twins.has(edge.from) && twins.has(edge.to))) {
        const moved = shiftEdge(edge, shift, (id) => ids.get(id) ?? id);
        const isOpen =
          region === here ||
          [edge.from, edge.to].every((id) => twins.has(id) || openPlaces.get(region)?.has(id));
        edges.push(isOpen ? moved : { ...moved, unlock: WorldMapUnlock.Elsewhere });
      }
    }
    for (const [x, y, species, scale] of map.trees) {
      const [mapX, mapY] = shift([x, y]);
      const taken = frames.some(
        (frame) =>
          mapX >= frame.left && mapX < frame.right && mapY >= frame.top && mapY < frame.bottom,
      );
      if (!taken) {
        trees.push([mapX, mapY, species, scale]);
      }
    }
    frames.push({
      left: corner.x,
      top: corner.y,
      right: corner.x + map.frame.width,
      bottom: corner.y + map.frame.height,
    });
  }
  for (let index = 0; index < JAPAN_FORESTS.length; index += 3) {
    const [x = 0, y = 0, species = 0] = JAPAN_FORESTS.slice(index, index + 3);
    trees.push([x, y, species, FOREST_TREE_SCALE]);
  }
  for (const { from, to, kind, points } of JAPAN_LINKS) {
    const isOpen = [from, to].every(
      ({ region, id }) => region === here || openPlaces.get(region)?.has(id),
    );
    edges.push({
      from: japanId(here, from),
      to: japanId(here, to),
      kind,
      unlock: isOpen ? WorldMapUnlock.Start : WorldMapUnlock.Elsewhere,
      length: lengthOf(points),
      points,
    });
  }
  return {
    map: {
      frame: {
        width: JAPAN_ZONE.width * WORLD_MAP_SCALE,
        height: JAPAN_ZONE.height * WORLD_MAP_SCALE,
      },
      start: maps[here].start,
      // Les quatre cartes sortent du même prototype, avec la même liste d'essences.
      treeSpecies: maps[here].treeSpecies,
      nodes,
      edges,
      trees,
    },
    neighbours,
    placeId: (place) => {
      const id = japanId(here, place);
      return twinIds.get(id) ?? id;
    },
  };
}

/** Les réglages des quatre régions, posés sur la carte du Japon. */
export function japanLook(looks: Readonly<Record<JapanRegionId, RegionMapLook>>): RegionMapLook {
  const moved = JAPAN_REGIONS.map((region) => {
    const { x, y } = shiftOf(region);
    const { ships, volcanoes } = looks[region];
    return {
      ships: ships.map((point) => ({ x: point.x + x, y: point.y + y })),
      volcanoes: volcanoes.map((point) => ({ x: point.x + x, y: point.y + y })),
    };
  });
  return {
    atlas: JAPAN_ATLAS,
    siteLabels: Object.assign({}, ...JAPAN_REGIONS.map((region) => looks[region].siteLabels)),
    hasOverview: true,
    ships: moved.flatMap(({ ships }) => ships),
    volcanoes: moved.flatMap(({ volcanoes }) => volcanoes),
  };
}
