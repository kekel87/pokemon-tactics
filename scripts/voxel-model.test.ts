import { describe, expect, it } from "vitest";
import { VoxelModel } from "./voxel-model.js";

const RED = "#ff0000";
const BLUE = "#0000ff";
const INDICES_A_FACE = 6;

function read(glb: Buffer): { faces: number; bySide: number[] } {
  const length = glb.readUInt32LE(12);
  const { nodes, accessors } = JSON.parse(glb.subarray(20, 20 + length).toString()) as {
    nodes: [{ extras: { views: number[] } }];
    accessors: { count: number }[];
  };
  const { views } = nodes[0].extras;
  const total = accessors[3]?.count ?? 0;
  expect(views.reduce((sum, count) => sum + count, 0)).toBe(total);
  return {
    faces: total / INDICES_A_FACE,
    bySide: [0, 1, 2, 3].map(
      (side) =>
        views.reduce((sum, count, set) => sum + ((set >> side) & 1 ? count : 0), 0) /
        INDICES_A_FACE,
    ),
  };
}

function cube(): VoxelModel {
  const model = new VoxelModel();
  model.box([0, 0, 0], [5, 5, 5], RED);
  return model;
}

describe("faces d'un modèle voxel", () => {
  it("laisse le dessous, et ne montre que deux flancs et le dessus de chaque côté", () => {
    expect(read(cube().toGlb())).toEqual({ faces: 5, bySide: [3, 3, 3, 3] });
  });

  it("garde toutes les faces d'une pièce qui tourne sur elle-même", () => {
    expect(read(cube().toGlb({ isTurning: true }))).toEqual({ faces: 6, bySide: [6, 6, 6, 6] });
  });

  it("oublie un creux fermé, pas un trou ouvert vers le haut", () => {
    const closed = cube();
    closed.remove(2, 2, 2);
    expect(read(closed.toGlb()).faces).toBe(5);
    const open = cube();
    open.remove(2, 2, 5);
    expect(read(open.toGlb()).faces).toBeGreaterThan(5);
  });

  it("étend une face sous ce qui la recouvre, sans déborder sur une autre couleur", () => {
    const covered = cube();
    covered.box([2, 2, 6], [3, 3, 6], RED);
    // Four flanks and a top for each of the two boxes: the lower top goes on under the upper one.
    expect(read(covered.toGlb()).faces).toBe(10);
    const striped = cube();
    striped.box([0, 0, 5], [5, 2, 5], BLUE);
    // Tops 2, flank all red 1, flank with a blue edge 2, flanks with a blue corner 3 each.
    expect(read(striped.toGlb()).faces).toBe(11);
  });

  it("coupe en petits carreaux ce que le vent plie", () => {
    expect(read(cube().toGlb({ isSwaying: true })).faces).toBe(20);
  });
});
