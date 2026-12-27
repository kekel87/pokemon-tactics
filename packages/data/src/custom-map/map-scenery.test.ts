import { TerrainType } from "@pokemon-tactic/core";
import { describe, expect, it } from "vitest";
import { checkCustomMap } from "./check-custom-map";
import { type CustomMap, createFlatMap } from "./custom-map";
import { mapDefinitionOf } from "./custom-map-definition";
import { parseCustomMap, stringifyCustomMap } from "./custom-map-file";
import { type MapProp, propKindOf } from "./map-prop";
import { pictureColumnAt } from "./map-surroundings";

const FLAT = createFlatMap({ id: "essai", name: "Essai", width: 6, height: 6, blockId: "grass" });
const prop = (fields: Partial<MapProp>): MapProp => ({
  name: { fr: "Objet", en: "Object", es: "Objeto" },
  footprintWidth: 1,
  footprintHeight: 1,
  heightUnits: 0,
  ...fields,
});
const [HERBS, FLOWERS, TREE] = ["herbes", "fleurs", "arbre"].map(propKindOf) as [
  ReturnType<typeof propKindOf>,
  ReturnType<typeof propKindOf>,
  ReturnType<typeof propKindOf>,
];
const PROPS = {
  [HERBS]: prop({ isTallGrass: true, wind: 0.08 }),
  [FLOWERS]: prop({}),
  [TREE]: prop({ heightUnits: 3 }),
};
const errorsOf = (map: CustomMap): string[] => checkCustomMap(map).errors.map(({ code }) => code);

describe("objets propres à une carte", () => {
  const map: CustomMap = {
    ...FLAT,
    props: PROPS,
    decorations: [
      { kind: HERBS, x: 0, y: 0, turns: 2 },
      { kind: FLOWERS, x: 1, y: 0 },
      { kind: TREE, x: 2, y: 0 },
    ],
  };

  it("l'herbe haute posée donne le terrain, les fleurs rien, l'arbre un obstacle", () => {
    const [row] = mapDefinitionOf(map).tiles;
    expect(row?.slice(0, 3).map(({ terrain, height }) => [terrain, height])).toEqual([
      [TerrainType.TallGrass, 1],
      [TerrainType.Normal, 1],
      [TerrainType.Obstacle, 4],
    ]);
  });

  it("on peut partir dans l'herbe haute ou sur des fleurs, pas sous un arbre", () => {
    const spawns = {
      12: Array.from({ length: 12 }, (_, x) => [{ x: x % 6, y: Math.floor(x / 6) }]),
    };
    const covered = checkCustomMap({ ...map, spawns }).errors.filter(
      ({ code }) => code === "covered-spawns",
    );
    expect(covered.flatMap(({ cells }) => cells)).toEqual([{ x: 2, y: 0 }]);
  });

  it("l'herbe haute posée refuse un sol qui a déjà un effet", () => {
    const columns = FLAT.columns.map((column, index) => (index === 0 ? ["magma"] : column));
    expect(errorsOf({ ...map, columns })).toContain("decoration-ground");
  });
});

describe("contour libre", () => {
  const without = (...gone: number[]): CustomMap => ({
    ...FLAT,
    columns: FLAT.columns.map((column, index) => (gone.includes(index) ? [] : column)),
  });

  it("une case vide reliée au bord n'est une faute que sans contour libre", () => {
    expect(errorsOf(without(0, 1, 7))).toContain("empty-cells");
    expect(errorsOf({ ...without(0, 1, 7), hasFreeOutline: true })).not.toContain("empty-cells");
  });

  it("un trou au milieu reste une faute", () => {
    expect(errorsOf({ ...without(14), hasFreeOutline: true })).toContain("empty-cells");
  });
});

it("les objets, les alentours et le contour survivent au fichier", () => {
  const map: CustomMap = {
    ...FLAT,
    columns: FLAT.columns.map((column, index) => (index === 0 ? [] : column)),
    hasFreeOutline: true,
    props: PROPS,
    decorations: [{ kind: HERBS, x: 3, y: 3, turns: 1 }],
    surroundings: {
      margin: 1,
      columns: Array.from({ length: 64 }, (_, index) => (index < 10 ? ["sand"] : [])),
      scenery: [{ kind: TREE, x: -1, y: 2.5 }],
      walls: { "x-max": { kind: TREE, keep: 4, offset: 0.5 } },
    },
  };
  const reading = parseCustomMap(stringifyCustomMap(map));
  expect(reading).toEqual({ ok: true, map });
  expect(pictureColumnAt(map, 0, 0)).toEqual(["sand"]);
  expect(pictureColumnAt(map, 1, 0)).toEqual(["grass"]);
});
