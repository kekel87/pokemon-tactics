import { type CustomMap, columnAt, createFlatMap } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { planTerrainFaces, TOP_FACE } from "../terrain-faces";
import { loadedMapOf } from "../tiled-map";
import {
  paintSpawn,
  placeBlock,
  placeDecoration,
  placementCell,
  removeBlock,
  replaceBlock,
} from "./map-edits";
import { type GridRay, type MapPick, pickOnMap } from "./map-picking";

const FLAT = createFlatMap({ id: "essai", name: "Essai", width: 4, height: 4, blockId: "grass" });

function piled(piles: Readonly<Record<string, string[]>>): CustomMap {
  const columns = [...FLAT.columns];
  for (const [key, column] of Object.entries(piles)) {
    const [x = 0, y = 0] = key.split(",").map(Number);
    columns[y * FLAT.width + x] = column;
  }
  return { ...FLAT, columns };
}

/** Straight down on the middle of a cell. */
function above(x: number, y: number): GridRay {
  return {
    origin: { x: x + 0.5, y: y + 0.5, up: 20 },
    direction: { x: 0, y: 0, up: -1 },
  };
}

/** Level with the ground, from the far +x side. */
function levelWith(y: number, up: number): GridRay {
  return { origin: { x: 20, y: y + 0.5, up }, direction: { x: -1, y: 0, up: 0 } };
}

const SEEN = { withDecorations: true };

function pickAt(map: CustomMap, ray: GridRay): MapPick {
  const pick = pickOnMap(map, ray, SEEN);
  if (pick === null) {
    throw new Error("nothing under the pointer");
  }
  return pick;
}

describe("aiming at the map", () => {
  it("finds the top of a pile", () => {
    const map = piled({ "1,2": ["rock", "grass-half"] });
    expect(pickAt(map, above(1, 2))).toMatchObject({ x: 1, y: 2, index: 1, side: null });
  });

  it("finds the cube and the side touched from the side", () => {
    const map = piled({ "1,2": ["rock", "rock", "grass"] });
    expect(pickAt(map, levelWith(2, 1.5))).toMatchObject({
      x: 1,
      y: 2,
      index: 1,
      side: { dx: 1, dy: 0 },
    });
  });

  it("finds holes and decorations, and nothing outside", () => {
    const map = { ...piled({ "0,0": [] }), decorations: [{ kind: "tree", x: 3, y: 3 } as const] };
    expect(pickAt(map, above(0, 0))).toMatchObject({ x: 0, y: 0, index: -1 });
    expect(pickAt(map, above(3, 3)).decoration).toMatchObject({ kind: "tree" });
    expect(pickOnMap(map, above(3, 3), { withDecorations: false })?.decoration).toBeNull();
    expect(pickOnMap(map, above(7, 0), SEEN)).toBeNull();
  });
});

describe("editing the map", () => {
  it("piles up from the top and fills the next cell from a side", () => {
    const map = piled({ "1,2": ["rock", "rock"] });
    expect(placementCell(map, pickAt(map, above(1, 2)))).toEqual({ x: 1, y: 2 });
    expect(placementCell(map, pickAt(map, levelWith(2, 1.5)))).toEqual({ x: 2, y: 2 });
  });

  it("lays a block in place of a liquid", () => {
    const map = piled({ "1,1": ["sand", "water"] });
    const placed = placeBlock(map, { x: 1, y: 1 }, "rock");
    expect(placed && columnAt(placed, 1, 1)).toEqual(["sand", "rock"]);
  });

  it("stops at the highest pile", () => {
    const map = piled({ "0,0": Array<string>(8).fill("rock") });
    expect(placeBlock(map, { x: 0, y: 0 }, "rock-half")).toBeNull();
  });

  it("takes one cube out and lets the rest down", () => {
    const map = piled({ "1,2": ["rock", "sand", "grass"] });
    const removed = removeBlock(map, pickAt(map, levelWith(2, 1.5)));
    expect(removed && columnAt(removed, 1, 2)).toEqual(["rock", "grass"]);
  });

  it("replaces the cube aimed at, never with a liquid under others", () => {
    const map = piled({ "1,2": ["rock", "sand", "grass"] });
    const pick = pickAt(map, levelWith(2, 1.5));
    const replaced = replaceBlock(map, pick, "wood");
    expect(replaced && columnAt(replaced, 1, 2)).toEqual(["rock", "wood", "grass"]);
    expect(replaceBlock(map, pick, "water")).toBeNull();
  });

  it("puts a decoration in place of the one it overlaps, inside the map only", () => {
    const tree = placeDecoration(FLAT, { x: 1, y: 1 }, "tree");
    const boulder = tree && placeDecoration(tree, { x: 0, y: 1 }, "rock_2x2");
    expect(boulder?.decorations).toEqual([{ kind: "rock_2x2", x: 0, y: 1 }]);
    expect(placeDecoration(FLAT, { x: 3, y: 1 }, "rock_2x2")).toBeNull();
  });

  it("moves a starting cell from one team to the other, then takes it back", () => {
    const first = paintSpawn(FLAT, { x: 0, y: 0 }, 2, 0);
    const second = first && paintSpawn(first, { x: 0, y: 0 }, 2, 1);
    expect(second?.spawns).toEqual({ 2: [[], [{ x: 0, y: 0 }]] });
    expect(second && paintSpawn(second, { x: 0, y: 0 }, 2, null)?.spawns).toEqual({});
  });
});

describe("faces to draw", () => {
  it("draws the tops and the rim of a flat map, nothing inside", () => {
    const faces = planTerrainFaces(loadedMapOf(FLAT));
    expect(faces.filter(({ face }) => face === TOP_FACE)).toHaveLength(16);
    expect(faces.filter(({ face }) => face !== TOP_FACE)).toHaveLength(16);
  });

  it("starts the texture of a side again with each new look", () => {
    const map = piled({ "0,0": ["rock", "rock", "grass", "grass-half"] });
    const sides = planTerrainFaces(loadedMapOf(map)).filter(
      ({ x, y, face }) => x === 0 && y === 0 && face === 0,
    );
    expect(sides.map(({ textureBottom }) => textureBottom)).toEqual([0, 2, 2]);
  });

  it("draws no wall between two cells of one pool", () => {
    const map = piled({ "1,1": ["water"], "2,1": ["water"] });
    const walls = planTerrainFaces(loadedMapOf(map)).filter(
      ({ x, y, face }) => x === 1 && y === 1 && face !== TOP_FACE,
    );
    expect(walls).toEqual([]);
  });

  it("keeps the wall of deep water to aim at from the shallow water beside it", () => {
    const map = piled({ "1,1": ["deep-water"], "2,1": ["water"], "1,2": ["deep-water"] });
    const walls = planTerrainFaces(loadedMapOf(map)).filter(({ material }) => material === "aim");
    expect(walls).toMatchObject([{ x: 1, y: 1, face: 0 }]);
  });
});
