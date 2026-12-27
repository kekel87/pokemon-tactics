import { TerrainType } from "@pokemon-tactic/core";
import { describe, expect, it } from "vitest";
import { checkCustomMap, type MapFinding } from "./check-custom-map";
import { type CustomMap, createFlatMap } from "./custom-map";
import { mapDefinitionOf } from "./custom-map-definition";
import { MapFileError, parseCustomMap, stringifyCustomMap } from "./custom-map-file";

function row(y: number): { x: number; y: number }[] {
  return Array.from({ length: 6 }, (_, x) => ({ x, y }));
}

const FLAT = createFlatMap({ id: "essai", name: "Essai", width: 6, height: 6, blockId: "grass" });
const READY: CustomMap = { ...FLAT, spawns: { 2: [row(0), row(5)] } };

function withColumns(map: CustomMap, columns: Readonly<Record<number, string[]>>): CustomMap {
  return { ...map, columns: map.columns.map((column, index) => columns[index] ?? column) };
}

function withRow(map: CustomMap, y: number, column: string[]): CustomMap {
  return withColumns(map, Object.fromEntries(row(y).map(({ x }) => [y * map.width + x, column])));
}

function codes(findings: readonly MapFinding[]): string[] {
  return findings.map(({ code }) => code);
}

function refusal(change: (file: Record<string, unknown>) => void): unknown {
  const file = JSON.parse(stringifyCustomMap(READY));
  change(file);
  return parseCustomMap(JSON.stringify(file));
}

describe("custom map file", () => {
  it("reads back what it wrote", () => {
    const map: CustomMap = {
      ...withColumns(READY, { 14: ["rock", "grass-half"], 15: [] }),
      decorations: [{ kind: "tree", x: 3, y: 3 }],
    };
    expect(parseCustomMap(stringifyCustomMap(map))).toEqual({ ok: true, map });
  });

  it("keeps a varied ground, and leaves the others without a word about it", () => {
    const varied: CustomMap = { ...READY, hasVariedGround: true };
    expect(parseCustomMap(stringifyCustomMap(varied))).toEqual({ ok: true, map: varied });
    expect(stringifyCustomMap(READY)).not.toContain("hasVariedGround");
    expect(
      refusal((file) => {
        file.hasVariedGround = "yes";
      }),
    ).toMatchObject({ error: MapFileError.Damaged, detail: "hasVariedGround" });
  });

  it("refuses text that is not a map", () => {
    expect(parseCustomMap("{")).toMatchObject({ error: MapFileError.NotJson });
    expect(parseCustomMap("{}")).toMatchObject({ error: MapFileError.NotAMap });
  });

  it("refuses a later version", () => {
    expect(
      refusal((file) => {
        file.schemaVersion = 2;
      }),
    ).toMatchObject({ error: MapFileError.UnsupportedVersion, detail: "2" });
  });

  it("names the block or decoration it does not know", () => {
    expect(
      refusal((file) => {
        file.palette = ["marble"];
      }),
    ).toMatchObject({ error: MapFileError.UnknownBlock, detail: "marble" });
    expect(
      refusal((file) => {
        file.decorations = [{ kind: "lamp", x: 0, y: 0 }];
      }),
    ).toMatchObject({ error: MapFileError.UnknownDecoration, detail: "lamp" });
  });

  it("refuses, without failing, objects where names are expected", () => {
    const trap = { toString: 1, valueOf: 1 };
    expect(
      refusal((file) => {
        file.palette = [trap];
      }),
    ).toMatchObject({ error: MapFileError.UnknownBlock });
    expect(
      refusal((file) => {
        file.decorations = [{ kind: trap, x: 0, y: 0 }];
      }),
    ).toMatchObject({ error: MapFileError.UnknownDecoration });
    expect(
      refusal((file) => {
        file.schemaVersion = trap;
      }),
    ).toMatchObject({ error: MapFileError.UnsupportedVersion });
  });

  it("refuses a name nobody could read in a list", () => {
    expect(
      refusal((file) => {
        file.name = "   ";
      }),
    ).toMatchObject({ error: MapFileError.Damaged, detail: "name" });
  });

  it("refuses lists longer than the map has cells", () => {
    expect(
      refusal((file) => {
        file.decorations = Array.from({ length: 37 }, () => ({ kind: "tree", x: 0, y: 0 }));
      }),
    ).toMatchObject({ error: MapFileError.Damaged, detail: "decorations" });
    expect(
      refusal((file) => {
        file.spawns = { 2: [Array.from({ length: 37 }, () => [0, 0]), []] };
      }),
    ).toMatchObject({ error: MapFileError.Damaged, detail: "spawns.2" });
  });

  it("refuses a void hidden under a block, and says where", () => {
    const withPile = (palette: unknown[], pile: unknown[]): unknown =>
      refusal((file) => {
        file.palette = palette;
        file.columns = READY.columns.map((_, index) => (index === 14 ? pile : [0]));
      });
    const hollow = { error: MapFileError.HiddenHollow, detail: "3, 3" };
    expect(withPile(["rock"], [0, null, 0])).toMatchObject(hollow);
    expect(withPile(["rock", "water"], [0, 1, 0])).toMatchObject(hollow);
    expect(withPile(["rock", "lava"], [1, 0])).toMatchObject(hollow);
    expect(withPile(["rock", "air"], [0, 1, 0])).toMatchObject({
      error: MapFileError.UnknownBlock,
      detail: "air",
    });
    expect(withPile(["rock", "water"], [0, 0, 1])).toMatchObject({ ok: true });
  });

  it("refuses missing cells and cells outside the map", () => {
    expect(
      refusal((file) => {
        file.width = 7;
      }),
    ).toMatchObject({ error: MapFileError.Damaged, detail: "columns" });
    expect(
      refusal((file) => {
        file.spawns = { 2: [[[6, 0]], []] };
      }),
    ).toMatchObject({ error: MapFileError.Damaged, detail: "spawns.2" });
  });
});

describe("custom map in play", () => {
  it("stacks cubes and half cubes, and stands on the last one", () => {
    const { tiles } = mapDefinitionOf(withColumns(READY, { 0: ["rock", "rock", "sand-half"] }));
    expect(tiles[0]?.[0]).toMatchObject({ height: 2.5, terrain: TerrainType.Sand });
  });

  it("fields as many Pokemon as there are starting cells", () => {
    expect(mapDefinitionOf(READY).formats).toMatchObject([{ teamCount: 2, maxPokemonPerTeam: 6 }]);
  });
});

describe("map checker", () => {
  it("has nothing to say about a flat map with its starting zones", () => {
    expect(checkCustomMap(READY)).toEqual({ errors: [], warnings: [] });
  });

  it("asks for starting zones", () => {
    expect(codes(checkCustomMap(FLAT).errors)).toEqual(["no-spawns"]);
  });

  it("counts the missing starting cells of a team", () => {
    const map = { ...FLAT, spawns: { 2: [row(0), row(5).slice(0, 3)] } };
    expect(checkCustomMap(map).errors).toMatchObject([
      { code: "missing-spawns", team: 1, missing: 3 },
    ]);
  });

  it("counts once a starting cell named twice", () => {
    const twice = [...row(5).slice(1), { x: 1, y: 5 }];
    expect(checkCustomMap({ ...FLAT, spawns: { 2: [row(0), twice] } }).errors).toMatchObject([
      { code: "missing-spawns", team: 1, missing: 1 },
    ]);
  });

  it("shows starting cells nobody can stand on", () => {
    const inLava = checkCustomMap(withColumns(READY, { 0: ["lava"] })).errors;
    expect(inLava).toMatchObject([{ code: "blocked-spawns", team: 0, cells: [{ x: 0, y: 0 }] }]);
    const underTree = checkCustomMap({
      ...READY,
      decorations: [{ kind: "tree", x: 2, y: 5 }],
    }).errors;
    expect(underTree).toMatchObject([{ code: "covered-spawns", team: 1, cells: [{ x: 2, y: 5 }] }]);
  });

  it("shows a cell given to two teams", () => {
    const map = { ...FLAT, spawns: { 2: [row(0), [...row(5), { x: 1, y: 0 }]] } };
    expect(checkCustomMap(map).errors).toMatchObject([
      { code: "shared-spawns", team: 0, otherTeam: 1, cells: [{ x: 1, y: 0 }] },
    ]);
  });

  it("sees a wall between two teams, and a half cube that opens it", () => {
    const wall = withRow(READY, 2, ["rock", "rock"]);
    expect(codes(checkCustomMap(wall).errors)).toEqual(["no-path"]);
    const step = withColumns(wall, { 6: ["grass", "grass-half"], 18: ["grass", "grass-half"] });
    expect(checkCustomMap(step).errors).toEqual([]);
  });

  it("accepts a cliff one side can jump down from", () => {
    const cliff = [0, 1, 2].reduce((map, y) => withRow(map, y, ["rock", "rock"]), READY);
    expect(checkCustomMap(cliff).errors).toEqual([]);
  });

  it("shows holes", () => {
    expect(checkCustomMap(withColumns(READY, { 14: [] })).errors).toMatchObject([
      { code: "empty-cells", cells: [{ x: 2, y: 2 }] },
    ]);
  });

  it("shows decorations out of the map, on top of each other or in the lava", () => {
    const map: CustomMap = {
      ...withColumns(READY, { 14: ["lava"] }),
      decorations: [
        { kind: "rock_2x2", x: 5, y: 3 },
        { kind: "tree", x: 5, y: 3 },
        { kind: "tree", x: 2, y: 2 },
      ],
    };
    expect(codes(checkCustomMap(map).errors)).toEqual([
      "decoration-outside",
      "decoration-overlap",
      "decoration-ground",
    ]);
  });

  it("only warns about zones of different sizes and high steps", () => {
    const map = withColumns(
      { ...FLAT, spawns: { 2: [[...row(0), { x: 0, y: 1 }], row(5)] } },
      { 14: ["rock", "rock", "rock", "rock"] },
    );
    const check = checkCustomMap(map);
    expect(check.errors).toEqual([]);
    expect(codes(check.warnings)).toEqual(["uneven-zones", "height-jumps"]);
  });
});
