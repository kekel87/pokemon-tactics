import { createFlatMap } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { hidesMapFrom } from "./scenery-sight";
import { planTerrainFaces } from "./terrain-faces";
import { loadedMapOf } from "./tiled-map";

const FLAT = createFlatMap({ id: "essai", name: "Essai", width: 8, height: 8, blockId: "grass" });

describe("décor devant la carte", () => {
  const loaded = loadedMapOf(FLAT);
  const QUARTERS = [0, 1, 2, 3];
  const hiddenFrom = (x: number, y: number, top: number): number[] =>
    QUARTERS.filter((quarter) => hidesMapFrom(loaded, { x, y, top, radius: 1 }, quarter));

  it("un grand arbre d'un coin ne gêne que la vue qui passe par ce coin", () => {
    const corners = [
      [9, 9],
      [-2, 9],
      [-2, -2],
      [9, -2],
    ] as const;
    const views = corners.map(([x, y]) => hiddenFrom(x, y, 7));
    expect(views.map((view) => view.length)).toEqual([1, 1, 1, 1]);
    expect(new Set(views.flat()).size).toBe(4);
    // The first cell is at the back of the first view, the last one at its front.
    expect(views[0]).toEqual([0]);
  });

  it("un buisson ne gêne jamais", () => {
    expect(hiddenFrom(8, 8, 1.5)).toEqual([]);
  });
});

it("le sol des alentours et celui de la carte se touchent sans mur entre eux", () => {
  const margin = 1;
  const columns = Array.from({ length: 100 }, (_, index) => {
    const [x, y] = [(index % 10) - margin, Math.floor(index / 10) - margin];
    return x >= 0 && y >= 0 && x < 8 && y < 8 ? [] : ["grass"];
  });
  const faces = planTerrainFaces(
    loadedMapOf({ ...FLAT, surroundings: { margin, columns, scenery: [], walls: {} } }),
  );
  const tops = faces.filter(({ material }) => material === "top");
  const sides = faces.filter(({ material }) => material === "side");
  expect(tops).toHaveLength(100);
  expect(sides).toHaveLength(40);
  expect(sides.every(({ x, y }) => x === -1 || y === -1 || x === 8 || y === 8)).toBe(true);
});
