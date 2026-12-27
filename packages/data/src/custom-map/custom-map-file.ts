import type { Position } from "@pokemon-tactic/core";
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

function readDecorations(value: unknown, width: number, height: number): MapDecoration[] {
  return readCellList(value, width * height, "decorations").map((entry, index) => {
    const field = `decorations[${index}]`;
    if (!isRecord(entry)) {
      throw damaged(field);
    }
    const kind = nameOf(entry.kind);
    const definition = findDecoration(kind);
    if (definition === undefined) {
      throw new MapRefused(MapFileError.UnknownDecoration, kind);
    }
    return {
      kind: definition.kind,
      x: readIndex(entry.x, width, field),
      y: readIndex(entry.y, height, field),
    };
  });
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
    return {
      ok: true,
      map: {
        id: readText(value, "id"),
        name: readText(value, "name"),
        width,
        height,
        columns: readColumns(value.columns, readPalette(value.palette), width, height),
        decorations: readDecorations(value.decorations, width, height),
        spawns: readSpawns(value.spawns, width, height),
        ...(readFlag(value, "hasVariedGround") ? { hasVariedGround: true } : {}),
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
  const palette = [...new Set(map.columns.flat())].sort();
  const indexOf = new Map(palette.map((id, index) => [id, index]));
  const rows = Array.from({ length: map.height }, (_, y) =>
    map.columns
      .slice(y * map.width, (y + 1) * map.width)
      .map((column) => JSON.stringify(column.map((id) => indexOf.get(id))))
      .join(", "),
  );
  const decorations = [...map.decorations]
    .sort((a, b) => a.y - b.y || a.x - b.x || a.kind.localeCompare(b.kind))
    .map(({ kind, x, y }) => JSON.stringify({ kind, x, y }));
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
  "height": ${map.height},${map.hasVariedGround === true ? '\n  "hasVariedGround": true,' : ""}
  "palette": ${block(
    palette.map((id) => JSON.stringify(id)),
    "  ",
  )},
  "columns": ${block(rows, "  ")},
  "decorations": ${block(decorations, "  ")},
  "spawns": ${formats.length === 0 ? "{}" : `{\n${formats.join(",\n")}\n  }`}
}
`;
}

/** A JSON list with one entry per line. */
function block(entries: readonly string[], indent: string): string {
  return entries.length === 0
    ? "[]"
    : `[\n${entries.map((entry) => `${indent}  ${entry}`).join(",\n")}\n${indent}]`;
}
