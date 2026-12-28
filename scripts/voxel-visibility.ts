/**
 * What the camera of the game can see of a voxel model. It looks down at one fixed angle and rests on
 * four sides, so most faces never show: those under the model, those in its hollows, and from each
 * side those that look away. Axes are those of `voxel-model.ts`.
 */
import type { Vector } from "./voxel-model.js";

/** Ground covered while rising by one, towards the camera: `DIMETRIC_ELEVATION`. */
const REST_REACH = Math.SQRT2;
/** Bits 0 to 3: seen from that side, the camera at 45° plus as many quarter turns. */
export const SIDES = 4;
/** Seen only while the camera turns, or while the scenery folds, as if from higher up. */
export const PASSING = 1 << SIDES;
const FOLD_SHARES = [1, 0.6, 0.3, 0.02];
const TURN_STEP = Math.PI / 36;
/** Leans of the model against the ray: a hair for what stands still, the wind for what sways. */
const STILL_LEAN = 0.02;
const WIND_LEAN = 0.15;
/** Where a face is looked at, on each of its two axes. */
const SPOTS = [0.03, 0.35, 0.65, 0.97];

type Ray = readonly [number, number];

/** For a face direction then a voxel, from where that face shows; 0 when it never does. */
export type FaceViews = (normal: Vector) => (position: Vector) => number;

/** `isTurning`: the part turns on itself, every side of it shows. */
export function viewsOf(
  positions: readonly Vector[],
  { isSwaying, isTurning }: { isSwaying: boolean; isTurning: boolean },
): FaceViews {
  if (isTurning) {
    return () => () => PASSING * 2 - 1;
  }
  const low = [0, 1, 2].map((axis) =>
    positions.reduce((least, position) => Math.min(least, position[axis as 0]), 0),
  ) as [number, number, number];
  const size = [0, 1, 2].map(
    (axis) =>
      positions.reduce((most, position) => Math.max(most, position[axis as 0]), 0) -
      (low[axis as 0] ?? 0) +
      1,
  ) as [number, number, number];
  const filled = new Uint8Array(size[0] * size[1] * size[2]);
  const indexOf = (x: number, y: number, z: number): number => (z * size[1] + y) * size[0] + x;
  for (const [x, y, z] of positions) {
    filled[indexOf(x - low[0], y - low[1], z - low[2])] = 1;
  }

  /**
   * Where a ray can still leave from, since it only goes sideways and up: the hollow of a building has
   * no way out, and every one of its rays would be followed for nothing.
   */
  const open = new Uint8Array(filled.length);
  for (let z = size[2] - 1; z >= 0; z--) {
    const reached: number[] = [];
    const reach = (x: number, y: number): void => {
      if (x < 0 || y < 0 || x >= size[0] || y >= size[1]) {
        return;
      }
      const at = indexOf(x, y, z);
      if (filled[at] === 0 && open[at] === 0) {
        open[at] = 1;
        reached.push(x, y);
      }
    };
    for (let y = 0; y < size[1]; y++) {
      for (let x = 0; x < size[0]; x++) {
        const isEdge = x === 0 || y === 0 || x === size[0] - 1 || y === size[1] - 1;
        if (isEdge || z === size[2] - 1 || open[indexOf(x, y, z + 1)] === 1) {
          reach(x, y);
        }
      }
    }
    while (reached.length > 0) {
      const y = reached.pop() ?? 0;
      const x = reached.pop() ?? 0;
      reach(x - 1, y);
      reach(x + 1, y);
      reach(x, y - 1);
      reach(x, y + 1);
    }
  }
  const isOpen = (x: number, y: number, z: number): boolean =>
    x < 0 || y < 0 || x >= size[0] || y >= size[1] || z >= size[2] || open[indexOf(x, y, z)] === 1;

  /** Follows a ray that rises by one while it goes by `ray`, from voxel to voxel. */
  function reachesSky(fromX: number, fromY: number, fromZ: number, [goX, goY]: Ray): boolean {
    let x = Math.floor(fromX);
    let y = Math.floor(fromY);
    let z = Math.floor(fromZ);
    const stepX = Math.sign(goX);
    const stepY = Math.sign(goY);
    const everyX = Math.abs(1 / goX);
    const everyY = Math.abs(1 / goY);
    let nextX = (goX > 0 ? x + 1 - fromX : fromX - x) * everyX;
    let nextY = (goY > 0 ? y + 1 - fromY : fromY - y) * everyY;
    let nextZ = z + 1 - fromZ;
    while (x >= 0 && y >= 0 && x < size[0] && y < size[1] && z < size[2]) {
      if (z >= 0 && filled[indexOf(x, y, z)] === 1) {
        return false;
      }
      if (nextX < nextY && nextX < nextZ) {
        x += stepX;
        nextX += everyX;
      } else if (nextY < nextZ) {
        y += stepY;
        nextY += everyY;
      } else {
        z += 1;
        nextZ += 1;
      }
    }
    return true;
  }

  const lean = isSwaying ? WIND_LEAN : STILL_LEAN;
  const restRays = Array.from({ length: SIDES }, (_, side) => {
    const angle = Math.PI / 4 + (side * Math.PI) / 2;
    const [x, y] = [Math.cos(angle) * REST_REACH, Math.sin(angle) * REST_REACH];
    return [
      [x + lean, y],
      [x, y + lean],
      [x - lean, y],
      [x, y - lean],
    ] as const satisfies readonly Ray[];
  });
  const passingRays = FOLD_SHARES.flatMap((share) =>
    Array.from({ length: Math.round((2 * Math.PI) / TURN_STEP) }, (_, step): Ray => {
      const angle = (step + 0.5) * TURN_STEP;
      return [Math.cos(angle) * REST_REACH * share, Math.sin(angle) * REST_REACH * share];
    }),
  );

  /** The rays of `rays` that come from in front of a face. */
  const facingOf = (rays: readonly Ray[], normal: Vector): readonly Ray[] =>
    rays.filter(([x, y]) => x * normal[0] + y * normal[1] + normal[2] > 0);

  function isSeen(position: Vector, normal: Vector, rays: readonly Ray[]): boolean {
    const [x, y, z] = [position[0] - low[0], position[1] - low[1], position[2] - low[2]];
    if (!isOpen(x + normal[0], y + normal[1], z + normal[2])) {
      return false;
    }
    for (const u of SPOTS) {
      for (const v of SPOTS) {
        const fromX = x + (normal[0] === 0 ? u : normal[0] > 0 ? 1.001 : -0.001);
        const fromY =
          y + (normal[1] === 0 ? (normal[0] === 0 ? v : u) : normal[1] > 0 ? 1.001 : -0.001);
        const fromZ = z + (normal[2] === 0 ? v : 1.001);
        for (const ray of rays) {
          if (reachesSky(fromX, fromY, fromZ, ray)) {
            return true;
          }
        }
      }
    }
    return false;
  }

  return (normal) => {
    const sides = restRays.map((rays) => facingOf(rays, normal));
    const passing = facingOf(passingRays, normal);
    return (position) => {
      if (normal[2] < 0) {
        return 0;
      }
      let views = 0;
      for (const [side, rays] of sides.entries()) {
        views |= isSeen(position, normal, rays) ? 1 << side : 0;
      }
      return views !== 0 || isSeen(position, normal, passing) ? views | PASSING : 0;
    };
  };
}
