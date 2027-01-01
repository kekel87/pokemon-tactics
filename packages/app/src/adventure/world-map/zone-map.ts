import {
  type WorldMap,
  type WorldMapEdge,
  type WorldMapEdgeKind,
  type WorldMapNode,
  WorldMapNodeKind,
  type WorldMapPoint,
  WorldMapUnlock,
} from "@pokemon-tactic/core";
import type { AdventureRegionId } from "@pokemon-tactic/data";
import type { CloudFront } from "./cloud-bank";
import { type MapZone, WORLD_MAP_SCALE } from "./map-zones";
import type { RegionMapLook } from "./region-map-look";
import { WILDLIFE, type Wildlife } from "./wildlife";

/** Un nœud d'une région voisine de celle où est Red. */
export interface NeighbourNode {
  readonly region: AdventureRegionId;
  /** Son id dans la carte de sa région. */
  readonly id: string;
}

/** Une ligne d'une région à l'autre, en pixels de la carte de la zone. */
export interface ZoneLink {
  readonly from: NeighbourNode;
  readonly to: NeighbourNode;
  readonly kind: WorldMapEdgeKind;
  readonly points: readonly WorldMapPoint[];
}

const CORNER_CUTS = 4;

/** Arrondit un tracé : chaque angle est coupé, plusieurs fois ; les deux bouts ne bougent pas. */
export function smoothed(points: readonly WorldMapPoint[]): readonly WorldMapPoint[] {
  let line = points;
  for (let round = 0; round < CORNER_CUTS; round++) {
    line = line.flatMap(([x, y], index): WorldMapPoint[] => {
      const next = line[index + 1];
      if (next === undefined) {
        return [[x, y]];
      }
      const at = (share: number): WorldMapPoint => [
        x + (next[0] - x) * share,
        y + (next[1] - y) * share,
      ];
      return index === 0 ? [[x, y], at(0.75)] : [at(0.25), at(0.75)];
    });
  }
  return line;
}

/** Les régions d'une zone en une carte. Celle où est Red garde ses ids, les autres sont préfixées (`johto:route-29`). */
export interface ZoneMap {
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

function shiftOf(zone: MapZone, region: AdventureRegionId): { x: number; y: number } {
  const { x = 0, y = 0 } = zone.corners.get(region) ?? {};
  return { x: x * WORLD_MAP_SCALE, y: y * WORLD_MAP_SCALE };
}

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

/** Ce qu'une zone ajoute à ses régions. */
export interface ZoneDecor {
  /** Forêts hors des cadres : pied de l'arbre en pixels de carte et essence, à la suite. */
  readonly forests: readonly number[];
  readonly links: readonly ZoneLink[];
}

/** Les lieux que Red peut atteindre dans chaque région voisine déjà commencée, par leur id de région. */
export type OpenPlaces = ReadonlyMap<AdventureRegionId, ReadonlySet<string>>;

/** L'id d'un lieu sur la carte de la zone, vue d'une région. */
export const zoneId = (
  here: AdventureRegionId,
  { region, id }: { region: AdventureRegionId; id: string },
): string => (region === here ? id : `${region}:${id}`);

/**
 * Assemble les cartes. Un lieu que deux régions partagent n'est gardé qu'une fois ; un arbre n'est gardé que
 * par la première région dont le cadre le contient, sinon les bois des bords seraient deux fois plus denses.
 */
export function joinZone(
  zone: MapZone,
  here: AdventureRegionId,
  maps: ReadonlyMap<AdventureRegionId, WorldMap>,
  { forests, links }: ZoneDecor,
  openPlaces: OpenPlaces,
): ZoneMap {
  const home = maps.get(here);
  if (home === undefined) {
    throw new Error(`${here} n'est pas dans sa zone`);
  }
  const order = [[here, home] as const, ...[...maps].filter(([region]) => region !== here)];
  const nodes: WorldMapNode[] = [];
  const edges: WorldMapEdge[] = [];
  const trees: WorldMap["trees"][number][] = [];
  const neighbours = new Map<string, NeighbourNode>();
  const twinIds = new Map<string, string>();
  const kept: { readonly rawId: string; readonly node: WorldMapNode }[] = [];
  const frames: { left: number; top: number; right: number; bottom: number }[] = [];
  for (const [region, map] of order) {
    const corner = shiftOf(zone, region);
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
        twinIds.set(zoneId(here, { region, id: node.id }), twin.node.id);
        continue;
      }
      const id = zoneId(here, { region, id: node.id });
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
  // Une forêt hors des cadres a les arbres des régions.
  const treeScale = home.trees[0]?.[3] ?? 1;
  for (let index = 0; index < forests.length; index += 3) {
    const [x = 0, y = 0, species = 0] = forests.slice(index, index + 3);
    trees.push([x, y, species, treeScale]);
  }
  for (const { from, to, kind, points } of links) {
    const isOpen = [from, to].every(
      ({ region, id }) => region === here || openPlaces.get(region)?.has(id),
    );
    edges.push({
      from: zoneId(here, from),
      to: zoneId(here, to),
      kind,
      unlock: isOpen ? WorldMapUnlock.Start : WorldMapUnlock.Elsewhere,
      length: lengthOf(points),
      points,
    });
  }
  return {
    map: {
      frame: {
        width: zone.width * WORLD_MAP_SCALE,
        height: zone.height * WORLD_MAP_SCALE,
      },
      start: home.start,
      // Toutes les cartes ont la même liste d'essences.
      treeSpecies: home.treeSpecies,
      nodes,
      edges,
      trees,
    },
    neighbours,
    placeId: (place) => {
      const id = zoneId(here, place);
      return twinIds.get(id) ?? id;
    },
  };
}

/** Une région sur la carte de sa zone : autour de ce centre vivent ses Pokémon. */
export interface Habitat {
  readonly x: number;
  readonly y: number;
  readonly wildlife: Wildlife;
}

/** Où écrire le nom d'une région vue de loin : au milieu de ses villes. */
export interface RegionName {
  readonly region: AdventureRegionId;
  readonly x: number;
  readonly y: number;
}

export interface ZoneLook extends RegionMapLook {
  readonly regionNames: readonly RegionName[];
  readonly habitats: readonly Habitat[];
  readonly clouds?: CloudFront;
}

const middleOf = (values: readonly number[]): number =>
  (Math.min(...values) + Math.max(...values)) / 2;

/** Les réglages des régions d'une zone, posés sur sa carte. */
export function zoneLook(
  zone: MapZone,
  maps: ReadonlyMap<AdventureRegionId, WorldMap>,
  looks: Readonly<Record<AdventureRegionId, RegionMapLook>>,
): ZoneLook {
  const regions = [...maps].map(([region, { frame, nodes }]) => ({
    region,
    frame,
    towns: nodes.filter(({ kind }) => kind === WorldMapNodeKind.Town),
    look: looks[region],
    corner: shiftOf(zone, region),
  }));
  const moved = (points: RegionMapLook["ships"], { x, y }: { x: number; y: number }) =>
    points.map((point) => ({ x: point.x + x, y: point.y + y }));
  return {
    siteLabels: Object.assign({}, ...regions.map(({ look }) => look.siteLabels)),
    ships: regions.flatMap(({ look, corner }) => moved(look.ships, corner)),
    volcanoes: regions.flatMap(({ look, corner }) => moved(look.volcanoes, corner)),
    regionNames: regions.map(({ region, towns, corner }) => ({
      region,
      x: corner.x + middleOf(towns.map(({ x }) => x)),
      y: corner.y + middleOf(towns.map(({ y }) => y)),
    })),
    habitats: regions.map(({ region, frame, corner }) => ({
      x: corner.x + frame.width / 2,
      y: corner.y + frame.height / 2,
      wildlife: WILDLIFE[region],
    })),
    ...(zone.clouds === undefined ? {} : { clouds: zone.clouds }),
  };
}
