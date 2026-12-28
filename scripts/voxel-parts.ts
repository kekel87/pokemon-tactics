/** Marks what moves in a model, once it is drawn. What each part does: `view-core/voxel-parts.ts`. */
import { FOAM_RINGS, VoxelPart } from "../packages/view-core/src/voxel-parts.js";
import type { VoxelColor, VoxelModel } from "./voxel-model.js";

const FOAM: VoxelColor = "#e4fbfa";

export function partOf(color: VoxelColor, part: number): VoxelColor {
  return `${color.slice(0, 7)}${part.toString(16)}` as VoxelColor;
}

/** Marks the voxels of these colours, all of them without. */
export function mark(model: VoxelModel, part: number, colors?: readonly VoxelColor[]): VoxelModel {
  model.paint((x, y, z) => {
    const color = model.colorAt(x, y, z);
    const isChosen = color !== undefined && (colors === undefined || colors.includes(color));
    return isChosen ? partOf(color, part) : null;
  });
  return model;
}

/** Foam on the water around what touches it: `under` is how high the hull still counts as wet. */
export function addFoam(model: VoxelModel, under = 1): VoxelModel {
  const wet = model.positions().filter(([, , z]) => z <= under);
  let edge = new Set(wet.map(([x, y]) => `${x},${y}`));
  const known = new Set(edge);
  for (let ring = 0; ring < FOAM_RINGS; ring++) {
    const next = new Set<string>();
    for (const place of edge) {
      const [x = 0, y = 0] = place.split(",").map(Number);
      for (const [u, v] of [
        [x + 1, y],
        [x - 1, y],
        [x, y + 1],
        [x, y - 1],
      ] as const) {
        const key = `${u},${v}`;
        if (!known.has(key)) {
          known.add(key);
          next.add(key);
          if (!model.has(u, v, 0)) {
            model.set(u, v, 0, partOf(FOAM, VoxelPart.Foam + ring));
          }
        }
      }
    }
    edge = next;
  }
  return model;
}

/** What drifts at anchor: the whole model bobs, the foam around it stays on the water. */
export function afloat(model: VoxelModel): VoxelModel {
  return addFoam(mark(model, VoxelPart.Floating));
}
