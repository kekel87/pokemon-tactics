/** How the objects of a map are drawn, against the drawing of the Pokemon sprites. Lengths in sprite pixels. */
export interface SceneryLook {
  /** Thickness of the black line around an object. */
  readonly outline: number;
  /** How dark the folds inside an object are, from 0 (none) to 1 (black). */
  readonly fold: number;
  /** 1 leaves the colours alone. */
  readonly saturation: number;
  readonly contrast: number;
  readonly ground: GroundLook | null;
}

/** The drawing of the game, Michaël's choice of 2026-12-28; null is the one from before. */
export const SCENERY_LOOK: SceneryLook = {
  outline: 1,
  fold: 0.45,
  saturation: 1.1,
  contrast: 1.05,
  ground: { grain: 0.7, edge: 0.5 },
};

/** How the ground is drawn; null leaves it as it is. */
export interface GroundLook {
  /** How much of its grain is kept: 1 all of it, 0 a single colour. */
  readonly grain: number;
  /** How dark the line is where the ground drops, from 0 (none) to 1 (black). */
  readonly edge: number;
}
