import type { LocalizedText, Position } from "@pokemon-tactic/core";
import { findBlock, getBlock } from "./block-catalog";
import {
  type CustomMap,
  isSpawnTeamCount,
  MAP_MAX_HEIGHT,
  MAP_MAX_SIZE,
  type MapDecoration,
  pileHeight,
  SPAWN_TEAM_COUNTS,
  type SpawnTeamCount,
  type SpawnZones,
} from "./custom-map";
import { findDecoration } from "./decoration-catalog";
import { isPropKind, type MapProp, type PropKind } from "./map-prop";
import {
  MAP_EDGES,
  type MapEdge,
  type MapSurroundings,
  type MapWall,
  SURROUNDINGS_MAX_MARGIN,
} from "./map-surroundings";

export const CUSTOM_MAP_FORMAT = "pokemon-tactics-map";
export const CUSTOM_MAP_SCHEMA_VERSION = 1;

/** Why a map file is refused. The interface words it; `detail` names the culprit. */
export const MapFileError = {
  NotJson: "not-json",
  NotAMap: "not-a-map",
  UnsupportedVersion: "unsupported-version",
  UnknownBlock: "unknown-block",
  UnknownDecoration: "unknown-decoration",
  HiddenHollow: "hidden-hollow",
  Damaged: "damaged",
} as const;
export type MapFileError = (typeof MapFileError)[keyof typeof MapFileError];

export type CustomMapReading =
  | { readonly ok: true; readonly map: CustomMap }
  | { readonly ok: false; readonly error: MapFileError; readonly detail: string };

class MapRefused extends Error {
  constructor(
    readonly error: MapFileError,
    readonly detail: string,
  ) {
    super(`${error}: ${detail}`);
  }
}

type JsonRecord = Readonly<Record<string, unknown>>;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** True for a file of ours, readable or not: a `.tmj` has no such mark. */
export function isCustomMapFile(value: unknown): boolean {
  return isRecord(value) && value.format === CUSTOM_MAP_FORMAT;
}

function damaged(detail: string): MapRefused {
  return new MapRefused(MapFileError.Damaged, detail);
}

function readText(record: JsonRecord, field: string): string {
  const value = record[field];
  if (typeof value !== "string" || value.trim() === "") {
    throw damaged(field);
  }
  return value;
}

function readList(value: unknown, field: string): readonly unknown[] {
  if (!Array.isArray(value)) {
    throw damaged(field);
  }
  return value;
}

/** A list with one entry per cell at most: a longer one would only choke whoever goes through it. */
function readCellList(value: unknown, cellCount: number, field: string): readonly unknown[] {
  const list = readList(value, field);
  if (list.length > cellCount) {
    throw damaged(field);
  }
  return list;
}

/** A whole number in `[0, limit)`. */
function readIndex(value: unknown, limit: number, field: string): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0 || value >= limit) {
    throw damaged(field);
  }
  return value;
}

function readSize(record: JsonRecord, field: string): number {
  const size = readIndex(record[field], MAP_MAX_SIZE + 1, field);
  if (size === 0) {
    throw damaged(field);
  }
  return size;
}

/** A yes or no the file may leave out: older maps know nothing of it. */
function readFlag(record: JsonRecord, field: string): boolean {
  const value = record[field] ?? false;
  if (typeof value !== "boolean") {
    throw damaged(field);
  }
  return value;
}

/** A value of the file, as told to the player. Not `String`, which fails on some objects. */
function nameOf(value: unknown): string {
  return typeof value === "string" ? value : (JSON.stringify(value) ?? "");
}

function readPalette(value: unknown): readonly string[] {
  return readList(value, "palette").map((id) => {
    if (typeof id !== "string" || findBlock(id) === undefined) {
      throw new MapRefused(MapFileError.UnknownBlock, nameOf(id));
    }
    return id;
  });
}

/**
 * A pile has no way to skip a level: only an entry left empty, or a liquid with something on it,
 * would leave a void under a block.
 */
function hasHiddenHollow(entries: readonly unknown[], pile: readonly string[]): boolean {
  return entries.includes(null) || pile.slice(0, -1).some((id) => getBlock(id).isLiquid);
}

function readColumns(
  value: unknown,
  palette: readonly string[],
  width: number,
  height: number,
): string[][] {
  const columns = readList(value, "columns");
  if (columns.length !== width * height) {
    throw damaged("columns");
  }
  return columns.map((column, index) => {
    const field = `columns[${index}]`;
    const entries = readList(column, field);
    const pile = entries
      .filter((entry) => entry !== null)
      .map((entry) => palette[readIndex(entry, palette.length, field)] ?? "");
    if (hasHiddenHollow(entries, pile)) {
      const cell = `${(index % width) + 1}, ${Math.floor(index / width) + 1}`;
      throw new MapRefused(MapFileError.HiddenHollow, cell);
    }
    if (pileHeight(pile) > MAP_MAX_HEIGHT) {
      throw damaged(field);
    }
    return pile;
  });
}

/** A finite number in `[min, max]`. */
function readNumber(value: unknown, min: number, max: number, field: string): number {
  if (typeof value !== "number" || !(value >= min && value <= max)) {
    throw damaged(field);
  }
  return value;
}

type Props = NonNullable<CustomMap["props"]>;

function readName(value: unknown, field: string): LocalizedText {
  if (!isRecord(value)) {
    throw damaged(field);
  }
  return { fr: readText(value, "fr"), en: readText(value, "en"), es: readText(value, "es") };
}

function readProps(value: unknown): Props {
  if (value === undefined) {
    return {};
  }
  if (!isRecord(value)) {
    throw damaged("props");
  }
  const props: Record<PropKind, MapProp> = {};
  for (const [kind, sheet] of Object.entries(value)) {
    if (!isPropKind(kind) || !isRecord(sheet)) {
      throw damaged(`props.${kind}`);
    }
    props[kind] = {
      name: readName(sheet.name, `props.${kind}`),
      footprintWidth: readSize(sheet, "footprintWidth"),
      footprintHeight: readSize(sheet, "footprintHeight"),
      heightUnits: readNumber(sheet.heightUnits, 0, MAP_MAX_HEIGHT, kind),
      ...(sheet.wind === undefined ? {} : { wind: readNumber(sheet.wind, 0, 1, kind) }),
      ...(readFlag(sheet, "isTallGrass") ? { isTallGrass: true } : {}),
    };
  }
  return props;
}

/** What a decoration is, wherever it stands. */
function readLook(
  entry: unknown,
  props: Props,
  field: string,
): { entry: JsonRecord; look: Pick<MapDecoration, "kind" | "turns"> } {
  if (!isRecord(entry)) {
    throw damaged(field);
  }
  const name = nameOf(entry.kind);
  const kind = isPropKind(name) && Object.hasOwn(props, name) ? name : findDecoration(name)?.kind;
  if (kind === undefined) {
    throw new MapRefused(MapFileError.UnknownDecoration, name);
  }
  const turns = entry.turns === undefined ? 0 : readIndex(entry.turns, 4, field);
  return { entry, look: { kind, ...(turns === 0 ? {} : { turns }) } };
}

function readDecorations(
  value: unknown,
  props: Props,
  width: number,
  height: number,
): MapDecoration[] {
  return readCellList(value, width * height, "decorations").map((each, index) => {
    const field = `decorations[${index}]`;
    const { entry, look } = readLook(each, props, field);
    return {
      ...look,
      x: readIndex(entry.x, width, field),
      y: readIndex(entry.y, height, field),
    };
  });
}

function readWalls(value: unknown, props: Props): MapSurroundings["walls"] {
  if (!isRecord(value)) {
    throw damaged("walls");
  }
  const walls: Partial<Record<MapEdge, MapWall>> = {};
  for (const [name, wall] of Object.entries(value)) {
    const field = `walls.${name}`;
    const edge = MAP_EDGES.find((candidate) => candidate === name);
    if (edge === undefined || !isRecord(wall)) {
      throw damaged(field);
    }
    const kind = nameOf(wall.kind);
    if (!isPropKind(kind) || !Object.hasOwn(props, kind)) {
      throw new MapRefused(MapFileError.UnknownDecoration, kind);
    }
    walls[edge] = {
      kind,
      keep: readNumber(wall.keep, 0, 1000, field),
      offset: readNumber(wall.offset, -MAP_MAX_SIZE, MAP_MAX_SIZE, field),
    };
  }
  return walls;
}

function readSurroundings(
  value: unknown,
  palette: readonly string[],
  props: Props,
  width: number,
  height: number,
): MapSurroundings {
  if (!isRecord(value)) {
    throw damaged("surroundings");
  }
  const margin = readIndex(value.margin, SURROUNDINGS_MAX_MARGIN + 1, "margin");
  const [across, along] = [width + 2 * margin, height + 2 * margin];
  return {
    margin,
    columns: readColumns(value.columns, palette, across, along),
    scenery: readCellList(value.scenery, across * along, "scenery").map((each, index) => {
      const field = `scenery[${index}]`;
      const { entry, look } = readLook(each, props, field);
      return {
        ...look,
        x: readNumber(entry.x, -margin, width - 1 + margin, field),
        y: readNumber(entry.y, -margin, height - 1 + margin, field),
      };
    }),
    walls: readWalls(value.walls, props),
  };
}

function readSpawns(value: unknown, width: number, height: number): CustomMap["spawns"] {
  if (!isRecord(value)) {
    throw damaged("spawns");
  }
  const spawns: Partial<Record<SpawnTeamCount, SpawnZones>> = {};
  for (const [key, zones] of Object.entries(value)) {
    const field = `spawns.${key}`;
    const teamCount = Number(key);
    const teams = readList(zones, field);
    if (!isSpawnTeamCount(teamCount) || teams.length !== teamCount) {
      throw damaged(field);
    }
    spawns[teamCount] = teams.map((cells) =>
      readCellList(cells, width * height, field).map((cell): Position => {
        const pair = readList(cell, field);
        return { x: readIndex(pair[0], width, field), y: readIndex(pair[1], height, field) };
      }),
    );
  }
  return spawns;
}

/** Reads a parsed map file. Strict: anything unknown or out of place refuses the whole file. */
export function readCustomMap(value: unknown): CustomMapReading {
  if (!isRecord(value) || !isCustomMapFile(value)) {
    return { ok: false, error: MapFileError.NotAMap, detail: "" };
  }
  if (value.schemaVersion !== CUSTOM_MAP_SCHEMA_VERSION) {
    return {
      ok: false,
      error: MapFileError.UnsupportedVersion,
      detail: nameOf(value.schemaVersion),
    };
  }
  try {
    const width = readSize(value, "width");
    const height = readSize(value, "height");
    const palette = readPalette(value.palette);
    const props = readProps(value.props);
    return {
      ok: true,
      map: {
        id: readText(value, "id"),
        name: readText(value, "name"),
        width,
        height,
        columns: readColumns(value.columns, palette, width, height),
        decorations: readDecorations(value.decorations, props, width, height),
        spawns: readSpawns(value.spawns, width, height),
        ...(readFlag(value, "hasVariedGround") ? { hasVariedGround: true } : {}),
        ...(readFlag(value, "hasFreeOutline") ? { hasFreeOutline: true } : {}),
        ...(value.props === undefined ? {} : { props }),
        ...(value.surroundings === undefined
          ? {}
          : {
              surroundings: readSurroundings(value.surroundings, palette, props, width, height),
            }),
      },
    };
  } catch (error) {
    if (error instanceof MapRefused) {
      return { ok: false, error: error.error, detail: error.detail };
    }
    throw error;
  }
}

export function parseCustomMap(text: string): CustomMapReading {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return { ok: false, error: MapFileError.NotJson, detail: "" };
  }
  return readCustomMap(value);
}

/**
 * The text of a map file. Stable (the same map always gives the same text) and one line per map row,
 * so that a git diff shows which rows moved.
 */
export function stringifyCustomMap(map: CustomMap): string {
  const { surroundings } = map;
  const palette = [...new Set([...map.columns, ...(surroundings?.columns ?? [])].flat())].sort();
  const indexOf = new Map(palette.map((id, index) => [id, index]));
  const rowsOf = (columns: CustomMap["columns"], width: number): string[] =>
    Array.from({ length: columns.length / width }, (_, y) =>
      columns
        .slice(y * width, (y + 1) * width)
        .map((column) => JSON.stringify(column.map((id) => indexOf.get(id))))
        .join(", "),
    );
  const linesOf = (decorations: readonly MapDecoration[]): string[] =>
    [...decorations]
      .sort((a, b) => a.y - b.y || a.x - b.x || a.kind.localeCompare(b.kind))
      .map(({ kind, x, y, turns }) => JSON.stringify({ kind, x, y, turns }));
  const formats = SPAWN_TEAM_COUNTS.flatMap((teamCount) => {
    const zones = map.spawns[teamCount];
    if (zones === undefined) {
      return [];
    }
    const teams = zones.map((cells) =>
      JSON.stringify([...cells].sort((a, b) => a.y - b.y || a.x - b.x).map(({ x, y }) => [x, y])),
    );
    return [`    "${teamCount}": ${block(teams, "    ")}`];
  });
  return `{
  "format": ${JSON.stringify(CUSTOM_MAP_FORMAT)},
  "schemaVersion": ${CUSTOM_MAP_SCHEMA_VERSION},
  "id": ${JSON.stringify(map.id)},
  "name": ${JSON.stringify(map.name)},
  "width": ${map.width},
  "height": ${map.height},${map.hasVariedGround === true ? '\n  "hasVariedGround": true,' : ""}${map.hasFreeOutline === true ? '\n  "hasFreeOutline": true,' : ""}
  "palette": ${block(
    palette.map((id) => JSON.stringify(id)),
    "  ",
  )},
  "columns": ${block(rowsOf(map.columns, map.width), "  ")},
${propLines(map)}  "decorations": ${block(linesOf(map.decorations), "  ")},
${
  surroundings === undefined
    ? ""
    : `  "surroundings": {
    "margin": ${surroundings.margin},
    "walls": ${JSON.stringify(surroundings.walls)},
    "columns": ${block(rowsOf(surroundings.columns, map.width + 2 * surroundings.margin), "    ")},
    "scenery": ${block(linesOf(surroundings.scenery), "    ")}
  },
`
}  "spawns": ${formats.length === 0 ? "{}" : `{\n${formats.join(",\n")}\n  }`}
}
`;
}

/** The objects of the map, one per line. */
function propLines({ props }: CustomMap): string {
  if (props === undefined) {
    return "";
  }
  const lines = Object.entries(props)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([kind, sheet]) => `    ${JSON.stringify(kind)}: ${JSON.stringify(sheet)}`);
  return `  "props": {\n${lines.join(",\n")}\n  },\n`;
}

/** A JSON list with one entry per line. */
function block(entries: readonly string[], indent: string): string {
  return entries.length === 0
    ? "[]"
    : `[\n${entries.map((entry) => `${indent}  ${entry}`).join(",\n")}\n${indent}]`;
}
