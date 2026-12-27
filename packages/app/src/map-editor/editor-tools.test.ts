import { type CustomMap, columnAt, createFlatMap } from "@pokemon-tactic/data";
import type { MapPick } from "@pokemon-tactic/view-core";
import { describe, expect, it } from "vitest";
import { applyArea, type EditorSelection } from "./editor-tools";

const FLAT = createFlatMap({ id: "a", name: "A", width: 5, height: 5, blockId: "grass" });
const SELECTION: EditorSelection = {
  mode: "blocks",
  tool: "place",
  area: "square",
  blockId: "rock",
  decorationKind: "tree",
  teamCount: 2,
  team: 0,
};

function withPiles(piles: Readonly<Record<string, string[]>>): CustomMap {
  return {
    ...FLAT,
    columns: FLAT.columns.map(
      (column, index) => piles[`${index % FLAT.width},${Math.floor(index / FLAT.width)}`] ?? column,
    ),
  };
}

function topOf(map: CustomMap, x: number, y: number): MapPick {
  return { x, y, index: columnAt(map, x, y).length - 1, side: null, decoration: null };
}

describe("drawing a zone", () => {
  it("only touches the cells level with the first one", () => {
    const map = withPiles({ "1,1": ["sand", "sand"], "2,1": ["water"] });
    const placed = applyArea(map, SELECTION, "place", topOf(map, 0, 0), { x: 2, y: 1 });
    expect(placed.cells).toHaveLength(4);
    expect(columnAt(placed.map, 0, 1)).toEqual(["grass", "rock"]);
    expect(columnAt(placed.map, 1, 1)).toEqual(["sand", "sand"]);
    expect(columnAt(placed.map, 2, 1)).toEqual(["water"]);
  });

  it("replaces and removes the tops", () => {
    const map = withPiles({ "0,0": ["sand", "sand"], "1,0": ["sand", "snow"] });
    const to = { x: 2, y: 0 };
    const replaced = applyArea(map, SELECTION, "replace", topOf(map, 0, 0), to).map;
    expect(replaced.columns.slice(0, 3)).toEqual([["sand", "rock"], ["sand", "rock"], ["grass"]]);
    const removed = applyArea(map, SELECTION, "remove", topOf(map, 0, 0), to).map;
    expect(removed.columns.slice(0, 3)).toEqual([["sand"], ["sand"], ["grass"]]);
  });

  it("clears trees without digging, and lays boulders side by side", () => {
    const decorating: EditorSelection = { ...SELECTION, mode: "decorations" };
    const wood: CustomMap = { ...FLAT, decorations: [{ kind: "tree", x: 1, y: 1 }] };
    const to = { x: 4, y: 4 };
    const cleared = applyArea(wood, decorating, "remove", topOf(wood, 0, 0), to).map;
    expect(cleared).toEqual({ ...wood, decorations: [] });

    const boulders: EditorSelection = { ...decorating, decorationKind: "rock_2x2" };
    const filled = applyArea(FLAT, boulders, "place", topOf(FLAT, 0, 0), to).map;
    expect(filled.decorations).toHaveLength(4);
  });

  it("paints and wipes a starting zone", () => {
    const starting: EditorSelection = { ...SELECTION, mode: "spawns" };
    const to = { x: 2, y: 1 };
    const painted = applyArea(FLAT, starting, "place", topOf(FLAT, 0, 0), to).map;
    expect(painted.spawns[2]?.[0]).toHaveLength(6);
    const wiped = applyArea(painted, { ...starting, team: null }, "place", topOf(FLAT, 0, 0), to);
    expect(wiped.map.spawns).toEqual({});
  });
});
