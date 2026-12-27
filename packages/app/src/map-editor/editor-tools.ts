import {
  type CustomMap,
  columnAt,
  decorationCells,
  decorationSheet,
  findBlock,
  getBlock,
  getDecoration,
  isInside,
  isPropKind,
  type PlaceableDecorationKind,
  pileHeight,
  type SpawnTeamCount,
} from "@pokemon-tactic/data";
import type { MapGhost } from "@pokemon-tactic/render-babylon";
import {
  type AreaShape,
  areaCells,
  type Cell,
  decorationAt,
  groundLevel,
  type MapPick,
  paintSpawn,
  pileUnder,
  placeBlock,
  placeDecoration,
  placementCell,
  removeBlock,
  removeDecoration,
  replaceBlock,
} from "@pokemon-tactic/view-core";

export type EditorMode = "blocks" | "decorations" | "spawns";
export const EDITOR_TOOLS = ["place", "replace", "remove", "pick"] as const;
export type EditorTool = (typeof EDITOR_TOOLS)[number];

/** What the palette is set to. */
export interface EditorSelection {
  readonly mode: EditorMode;
  readonly tool: EditorTool;
  /** What a held press draws: cells one by one, or one zone from corner to corner. */
  readonly area: AreaShape | "cell";
  readonly blockId: string;
  readonly decorationKind: PlaceableDecorationKind;
  readonly teamCount: SpawnTeamCount;
  /** Null: the eraser. */
  readonly team: number | null;
}

/** What one press does to the map: the tool of the palette, or the right button's removal. */
export type EditorAction = "place" | "replace" | "remove";

/** Thin enough to read as paint on the ground, not as a cube. */
const SPAWN_GHOST_HEIGHT = 0.05;

export function actionOf(selection: EditorSelection, isRemoving: boolean): EditorAction {
  if (isRemoving || selection.tool === "remove") {
    return "remove";
  }
  return selection.tool === "replace" && selection.mode === "blocks" ? "replace" : "place";
}

/** Decorations are aimed at to take them away; to lay something, one aims at the ground below. */
export function aimsAtDecorations(selection: EditorSelection, action: EditorAction): boolean {
  return selection.mode !== "spawns" && (action === "remove" || selection.tool === "pick");
}

/** The cell an action changes: during a drag, each is changed once. */
export function targetCell(
  map: CustomMap,
  selection: EditorSelection,
  action: EditorAction,
  pick: MapPick,
): Cell | null {
  return action === "place" && selection.mode === "blocks" ? placementCell(map, pick) : pick;
}

/** The map after the action, or null when it changes nothing. */
export function applyAction(
  map: CustomMap,
  selection: EditorSelection,
  action: EditorAction,
  pick: MapPick,
): CustomMap | null {
  const cell = targetCell(map, selection, action, pick);
  if (cell === null) {
    return null;
  }
  if (selection.mode === "spawns") {
    const team = action === "remove" ? null : selection.team;
    return paintSpawn(map, cell, selection.teamCount, team);
  }
  if (action === "remove") {
    const aimed = pick.decoration;
    return aimed === null ? removeBlock(map, pick) : removeDecoration(map, aimed);
  }
  if (selection.mode === "decorations") {
    return placeDecoration(map, cell, selection.decorationKind);
  }
  return action === "replace"
    ? replaceBlock(map, pick, selection.blockId)
    : placeBlock(map, cell, selection.blockId);
}

/** A map after a zone, and the cells the zone changed. */
export interface AreaResult {
  readonly map: CustomMap;
  readonly cells: readonly Cell[];
}

/** The height a zone stays at: cells a block would stand level with, or whose tops are level. */
function areaLevel(
  map: CustomMap,
  selection: EditorSelection,
  action: EditorAction,
  cell: Cell,
): number {
  return action === "place" && selection.mode === "blocks"
    ? groundLevel(map, cell)
    : pileHeight(columnAt(map, cell.x, cell.y));
}

/**
 * The action on every cell from the one pressed to `to`, at the height of the first. On a single
 * cell it is the plain click; beyond, it works from the top of each pile.
 */
export function applyArea(
  map: CustomMap,
  selection: EditorSelection,
  action: EditorAction,
  pick: MapPick,
  to: Cell,
): AreaResult {
  const from = targetCell(map, selection, action, pick);
  if (from === null || selection.area === "cell") {
    return { map, cells: [] };
  }
  if (from.x === to.x && from.y === to.y) {
    const next = applyAction(map, selection, action, pick);
    return next === null ? { map, cells: [] } : { map: next, cells: [from] };
  }
  const level = areaLevel(map, selection, action, from);
  const zone = areaCells(from, to, selection.area).filter(
    (cell) => isInside(map, cell.x, cell.y) && areaLevel(map, selection, action, cell) === level,
  );
  if (selection.mode === "decorations" && action !== "remove") {
    return fillWithDecorations(map, zone, selection.decorationKind);
  }
  // Clearing trees must not dig the ground between them.
  const takesDecorations =
    action === "remove" && (selection.mode === "decorations" || pick.decoration !== null);
  let next = map;
  const cells = zone.filter(({ x, y }) => {
    const decoration = takesDecorations ? decorationAt(next, { x, y }) : undefined;
    if (takesDecorations && decoration === undefined) {
      return false;
    }
    const top = { x, y, index: columnAt(next, x, y).length - 1, side: null };
    const changed = applyAction(next, selection, action, {
      ...top,
      decoration: decoration ?? null,
    });
    next = changed ?? next;
    return changed !== null;
  });
  return { map: next, cells };
}

/** Side by side, none out of the zone: a boulder must not push away the one laid before it. */
function fillWithDecorations(
  map: CustomMap,
  zone: readonly Cell[],
  kind: PlaceableDecorationKind,
): AreaResult {
  const keyOf = ({ x, y }: Cell): string => `${x},${y}`;
  const free = new Set(zone.map(keyOf));
  const cells: Cell[] = [];
  let next = map;
  for (const cell of zone) {
    const footprint = decorationCells(map, { kind, x: cell.x, y: cell.y });
    const changed = footprint.every((part) => free.has(keyOf(part)))
      ? placeDecoration(next, cell, kind)
      : null;
    if (changed !== null) {
      next = changed;
      for (const part of footprint) {
        free.delete(keyOf(part));
        cells.push(part);
      }
    }
  }
  return { map: next, cells };
}

/** What the pointer would do here, drawn before the click. */
export function ghostOf(
  map: CustomMap,
  selection: EditorSelection,
  action: EditorAction,
  pick: MapPick,
): MapGhost | null {
  const cell = targetCell(map, selection, action, pick);
  if (cell === null) {
    return null;
  }
  const isPossible = applyAction(map, selection, action, pick) !== null;
  const single = { x: cell.x, y: cell.y, width: 1, depth: 1 };
  const column = columnAt(map, pick.x, pick.y);

  if (selection.mode === "spawns") {
    const bottom = pileHeight(column);
    const tone = action === "remove" || selection.team === null ? "remove" : "place";
    return { ...single, bottom, top: bottom + SPAWN_GHOST_HEIGHT, texture: null, tone };
  }
  if (selection.tool === "pick" && action !== "remove") {
    return { ...frameOf(map, pick), tone: "place" };
  }
  if (action === "remove") {
    return isPossible ? { ...frameOf(map, pick), tone: "remove" } : null;
  }
  if (selection.mode === "decorations") {
    const { footprintWidth, footprintHeight, heightUnits } = getDecoration(
      selection.decorationKind,
    );
    const bottom = pileHeight(column);
    return {
      x: cell.x,
      y: cell.y - footprintHeight + 1,
      width: footprintWidth,
      depth: footprintHeight,
      bottom,
      top: bottom + heightUnits,
      texture: null,
      tone: isPossible ? "place" : "blocked",
    };
  }
  const block = getBlock(selection.blockId);
  const bottom =
    action === "replace"
      ? pileHeight(column.slice(0, Math.max(0, pick.index)))
      : pileHeight(pileUnder(map, cell));
  return {
    ...single,
    bottom,
    top: bottom + block.height,
    texture: isPossible ? block.texture : null,
    tone: isPossible ? "place" : "blocked",
  };
}

/** The box around what is aimed at: a cube or a whole decoration. */
function frameOf(map: CustomMap, pick: MapPick): Omit<MapGhost, "tone"> {
  if (pick.decoration !== null) {
    const { x, y, kind } = pick.decoration;
    const { footprintWidth, footprintHeight, heightUnits } = decorationSheet(map, kind);
    const bottom = pileHeight(columnAt(map, x, y));
    return {
      x,
      y: y - footprintHeight + 1,
      width: footprintWidth,
      depth: footprintHeight,
      bottom,
      top: bottom + heightUnits,
      texture: null,
    };
  }
  const column = columnAt(map, pick.x, pick.y);
  const bottom = pileHeight(column.slice(0, Math.max(0, pick.index)));
  const block = findBlock(column[pick.index] ?? "");
  return {
    x: pick.x,
    y: pick.y,
    width: 1,
    depth: 1,
    bottom,
    top: bottom + (block?.height ?? SPAWN_GHOST_HEIGHT),
    texture: null,
  };
}

/** The palette set to what is aimed at (the pipette), ready to lay it again. */
export function pickedSelection(
  map: CustomMap,
  selection: EditorSelection,
  pick: MapPick,
): EditorSelection | null {
  if (pick.decoration !== null) {
    const { kind } = pick.decoration;
    if (isPropKind(kind)) {
      // Drawn for this map alone: the palette has no such object.
      return null;
    }
    return { ...selection, mode: "decorations", tool: "place", decorationKind: kind };
  }
  const block = findBlock(columnAt(map, pick.x, pick.y)[pick.index] ?? "");
  if (block === undefined) {
    return null;
  }
  // A ramp cannot be laid: its half cube stands in for it.
  const blockId = block.slope === null ? block.id : block.id.replace(/-ramp-.*$/, "-half");
  return { ...selection, mode: "blocks", tool: "place", blockId };
}
