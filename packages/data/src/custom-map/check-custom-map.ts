import {
  canTraverse,
  isTerrainPassable,
  type MapDefinition,
  type Position,
  TerrainType,
} from "@pokemon-tactic/core";
import {
  type CustomMap,
  columnAt,
  isInside,
  type MapDecoration,
  SPAWN_TEAM_COUNTS,
  type SpawnTeamCount,
  type SpawnZones,
} from "./custom-map";
import { mapDefinitionOf, pokemonPerTeam } from "./custom-map-definition";
import { decorationCells, type PlaceableDecorationKind } from "./decoration-catalog";

/** Above it, a step between two cells is worth a warning. */
const MAX_HEIGHT_JUMP = 2;

const NEIGHBOUR_STEPS: readonly Position[] = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
];

/** A problem of a map and the cells it concerns. The interface words it. Teams count from 0. */
export type MapFinding =
  | { readonly code: "no-spawns"; readonly cells: readonly Position[] }
  | { readonly code: "empty-cells"; readonly cells: readonly Position[] }
  | {
      readonly code: "missing-spawns";
      readonly cells: readonly Position[];
      readonly teamCount: SpawnTeamCount;
      readonly team: number;
      readonly missing: number;
    }
  | {
      readonly code: "blocked-spawns" | "covered-spawns" | "stuck-spawns";
      readonly cells: readonly Position[];
      readonly teamCount: SpawnTeamCount;
      readonly team: number;
    }
  | {
      readonly code: "shared-spawns" | "no-path";
      readonly cells: readonly Position[];
      readonly teamCount: SpawnTeamCount;
      readonly team: number;
      readonly otherTeam: number;
    }
  | {
      readonly code:
        | "decoration-outside"
        | "decoration-overlap"
        | "decoration-ground"
        | "decoration-uneven";
      readonly cells: readonly Position[];
      readonly kind: PlaceableDecorationKind;
    }
  | {
      readonly code: "uneven-zones";
      readonly cells: readonly Position[];
      readonly teamCount: SpawnTeamCount;
    }
  | { readonly code: "height-jumps"; readonly cells: readonly Position[] };

export interface MapCheck {
  /** Must be empty for the map to be played. */
  readonly errors: readonly MapFinding[];
  readonly warnings: readonly MapFinding[];
}

const keyOf = ({ x, y }: Position): string => `${x},${y}`;

function isPassableAt(definition: MapDefinition, { x, y }: Position): boolean {
  const tile = definition.tiles[y]?.[x];
  return tile !== undefined && isTerrainPassable(tile.terrain);
}

/** Can a Pokemon on foot step from one cell to the next, heights included? */
function canStep(definition: MapDefinition, from: Position, to: Position): boolean {
  const source = definition.tiles[from.y]?.[from.x];
  const target = definition.tiles[to.y]?.[to.x];
  return (
    source !== undefined &&
    target !== undefined &&
    canTraverse({
      fromHeight: source.height,
      toHeight: target.height,
      fromTerrain: source.terrain,
      toTerrain: target.terrain,
      isFlying: false,
      isGhost: false,
    })
  );
}

function neighboursOf({ x, y }: Position): Position[] {
  return NEIGHBOUR_STEPS.map((step) => ({ x: x + step.x, y: y + step.y }));
}

/** Every cell a Pokemon on foot can walk to from one of `starts`. */
function reachableFrom(definition: MapDefinition, starts: readonly Position[]): Set<string> {
  const queue = starts.filter((start) => isPassableAt(definition, start));
  const reached = new Set(queue.map(keyOf));
  for (const current of queue) {
    for (const next of neighboursOf(current)) {
      if (!reached.has(keyOf(next)) && canStep(definition, current, next)) {
        reached.add(keyOf(next));
        queue.push(next);
      }
    }
  }
  return reached;
}

function checkZones(
  definition: MapDefinition,
  covered: ReadonlySet<string>,
  teamCount: SpawnTeamCount,
  zones: SpawnZones,
): MapFinding[] {
  const findings: MapFinding[] = [];
  const needed = pokemonPerTeam(teamCount);
  zones.forEach((cells, team) => {
    const subject = { teamCount, team } as const;
    if (cells.length < needed) {
      findings.push({
        ...subject,
        code: "missing-spawns",
        cells,
        missing: needed - cells.length,
      });
    }
    const underDecoration = cells.filter((cell) => covered.has(keyOf(cell)));
    if (underDecoration.length > 0) {
      findings.push({ ...subject, code: "covered-spawns", cells: underDecoration });
    }
    const blocked = cells.filter(
      (cell) => !covered.has(keyOf(cell)) && !isPassableAt(definition, cell),
    );
    if (blocked.length > 0) {
      findings.push({ ...subject, code: "blocked-spawns", cells: blocked });
    }
    const stuck = cells.filter(
      (cell) =>
        isPassableAt(definition, cell) &&
        !neighboursOf(cell).some((next) => canStep(definition, cell, next)),
    );
    if (stuck.length > 0) {
      findings.push({ ...subject, code: "stuck-spawns", cells: stuck });
    }
  });

  const reached = zones.map((cells) => reachableFrom(definition, cells));
  const reaches = (from: number, to: number): boolean =>
    (zones[to] ?? []).some((cell) => reached[from]?.has(keyOf(cell)));
  zones.forEach((cells, team) => {
    zones.slice(team + 1).forEach((otherCells, offset) => {
      const otherTeam = team + 1 + offset;
      const otherKeys = new Set(otherCells.map(keyOf));
      const shared = cells.filter((cell) => otherKeys.has(keyOf(cell)));
      if (shared.length > 0) {
        findings.push({ code: "shared-spawns", cells: shared, teamCount, team, otherTeam });
      }
      // One way is enough: a team on a cliff can jump down on the other.
      const isPlayable = [...cells, ...otherCells].every((cell) => isPassableAt(definition, cell));
      if (
        cells.length > 0 &&
        otherCells.length > 0 &&
        isPlayable &&
        !reaches(team, otherTeam) &&
        !reaches(otherTeam, team)
      ) {
        findings.push({
          code: "no-path",
          cells: [...cells, ...otherCells],
          teamCount,
          team,
          otherTeam,
        });
      }
    });
  });
  return findings;
}

/** Errors and warnings about how decorations sit, and the cells they cover. */
function checkDecorations(
  map: CustomMap,
  bare: MapDefinition,
): { errors: MapFinding[]; warnings: MapFinding[]; covered: Set<string> } {
  const errors: MapFinding[] = [];
  const warnings: MapFinding[] = [];
  const covered = new Set<string>();
  for (const decoration of map.decorations) {
    const { kind } = decoration;
    const footprint = decorationCells(decoration);
    const cells = footprint.filter(({ x, y }) => isInside(map, x, y));
    if (cells.length < footprint.length) {
      errors.push({ code: "decoration-outside", cells, kind });
    }
    const taken = cells.filter((cell) => covered.has(keyOf(cell)));
    if (taken.length > 0) {
      errors.push({ code: "decoration-overlap", cells: taken, kind });
    }
    const terrains = cells.map(({ x, y }) => bare.tiles[y]?.[x]?.terrain);
    const groundless = cells.filter(
      (_, index) =>
        terrains[index] === TerrainType.DeepWater || terrains[index] === TerrainType.Lava,
    );
    if (groundless.length > 0) {
      errors.push({ code: "decoration-ground", cells: groundless, kind });
    }
    if (new Set(cells.map(({ x, y }) => bare.tiles[y]?.[x]?.height)).size > 1) {
      warnings.push({ code: "decoration-uneven", cells, kind });
    }
    for (const cell of cells) {
      covered.add(keyOf(cell));
    }
  }
  return { errors, warnings, covered };
}

/** Cells on either side of a step too high to jump down from, decorations left out. */
function heightJumps(bare: MapDefinition): Position[] {
  const cells = new Map<string, Position>();
  for (const row of bare.tiles) {
    for (const { position, height } of row) {
      for (const next of neighboursOf(position)) {
        const other = bare.tiles[next.y]?.[next.x];
        if (other !== undefined && height - other.height > MAX_HEIGHT_JUMP) {
          cells.set(keyOf(position), position);
          cells.set(keyOf(next), next);
        }
      }
    }
  }
  return [...cells.values()];
}

/** Everything wrong with a map: what the editor paints red, and what a battle refuses to start on. */
export function checkCustomMap(map: CustomMap): MapCheck {
  const definition = mapDefinitionOf(map);
  const bare = mapDefinitionOf({ ...map, decorations: [] });
  const decorations = checkDecorations(map, bare);
  const errors: MapFinding[] = [];
  const warnings: MapFinding[] = [];

  const emptyCells = bare.tiles
    .flat()
    .map(({ position }) => position)
    .filter(({ x, y }) => columnAt(map, x, y).length === 0);
  if (emptyCells.length > 0) {
    errors.push({ code: "empty-cells", cells: emptyCells });
  }
  errors.push(...decorations.errors);

  const formats = SPAWN_TEAM_COUNTS.flatMap((teamCount) => {
    const zones = map.spawns[teamCount];
    return zones === undefined ? [] : [{ teamCount, zones }];
  });
  if (formats.length === 0) {
    errors.push({ code: "no-spawns", cells: [] });
  }
  for (const { teamCount, zones } of formats) {
    errors.push(...checkZones(definition, decorations.covered, teamCount, zones));
    const isComplete = zones.every((cells) => cells.length >= pokemonPerTeam(teamCount));
    if (isComplete && new Set(zones.map((cells) => cells.length)).size > 1) {
      warnings.push({ code: "uneven-zones", cells: zones.flat(), teamCount });
    }
  }

  warnings.push(...decorations.warnings);
  const jumps = heightJumps(bare);
  if (jumps.length > 0) {
    warnings.push({ code: "height-jumps", cells: jumps });
  }
  return { errors, warnings };
}

/** The decoration covering a cell, if any. */
export function decorationAt(map: CustomMap, x: number, y: number): MapDecoration | undefined {
  return map.decorations.find((decoration) =>
    decorationCells(decoration).some((cell) => cell.x === x && cell.y === y),
  );
}
