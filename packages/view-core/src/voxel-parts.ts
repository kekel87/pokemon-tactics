/**
 * What moves in a voxel model, on its own and very little. A model says so in the alpha of its
 * vertex colours, which nothing else reads: one mesh, one draw, and the shader does the rest
 * (`MovingPartsPlugin`). 255 stands still.
 */
export const VoxelPart = {
  /** Rises and sinks with the water, the whole of it at once. */
  Floating: 240,
  /** Waves around the pole that stands in the middle of the model. */
  Cloth: 224,
  /** Shines now and then, when a band of light crosses it. */
  Shining: 192,
  /** Comes and goes on the water; the next two values are further from the object. */
  Foam: 176,
  /** Glass of a window, lit from inside at night. */
  Glass: 160,
} as const;
export type VoxelPart = (typeof VoxelPart)[keyof typeof VoxelPart];

export const FOAM_RINGS = 3;

const STILL = 255;

/** Whether anything moves in a model, from its vertex colours: four numbers between 0 and 1 for each. */
export function hasMovingParts(colors: ArrayLike<number>): boolean {
  for (let at = 3; at < colors.length; at += 4) {
    if (Math.round((colors[at] ?? 1) * STILL) < STILL) {
      return true;
    }
  }
  return false;
}
