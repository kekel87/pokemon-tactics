import {
  type CustomMap,
  columnAt,
  findBlock,
  getBlock,
  getDecoration,
  type PlaceableDecorationKind,
  pileHeight,
  type SpawnTeamCount,
} from "@pokemon-tactic/data";
import type { MapGhost } from "@pokemon-tactic/render-babylon";
import {
  type Cell,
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
    const { footprintWidth, footprintHeight, heightUnits } = getDecoration(kind);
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
