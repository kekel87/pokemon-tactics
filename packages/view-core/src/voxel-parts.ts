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
  /** Somebody who hops; four values, that do not hop together. */
  Crowd: 208,
} as const;
export type VoxelPart = (typeof VoxelPart)[keyof typeof VoxelPart];

export const CROWD_GROUPS = 4;
export const FOAM_RINGS = 3;

const STILL = 255;

/** What a model holds, from its vertex colours: four numbers between 0 and 1 for each. */
export function partsIn(colors: ArrayLike<number>): { hasMoving: boolean; hasCrowd: boolean } {
  let [hasMoving, hasCrowd] = [false, false];
  for (let at = 3; at < colors.length; at += 4) {
    const part = Math.round((colors[at] ?? 1) * STILL);
    hasMoving ||= part < STILL;
    hasCrowd ||= part >= VoxelPart.Crowd && part < VoxelPart.Crowd + CROWD_GROUPS;
  }
  return { hasMoving, hasCrowd };
}
