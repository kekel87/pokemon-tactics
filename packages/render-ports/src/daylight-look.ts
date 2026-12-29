type Tint = readonly [number, number, number];

/** A sun that stays put over the map: lit faces, faces in the shade, and the shadows it throws. */
export interface DaylightLook {
  /** Where the sun stands, seen from the middle of the map (x, up, z). */
  readonly sun: readonly [number, number, number];
  /** What a colour becomes in the sun, and in the shade. */
  readonly lit: Tint;
  readonly shade: Tint;
  /** The same shade for the Pokémon and the trainers, who must stay easy to read. */
  readonly spriteShade: Tint;
  /**
   * Light left on a face turned away from the sun, from 0 (as in a shadow) to 1 (as in the sun): its own
   * colours are already darker, and the steps of a roof would otherwise draw stripes.
   */
  readonly turnedAway: number;
  /** Softness of the edge of a shadow, in tiles. */
  readonly softness: number;
  /** The line around the objects: 1 black, 0 the colour of the object. */
  readonly ink: number;
  /** Thickness of that line, against the usual one. */
  readonly outline: number;
}

/** On trial (TACHE-62), after Final Fantasy Tactics: The Ivalice Chronicles. */
export const DAYLIGHT_LOOK: DaylightLook = {
  sun: [0.62, 0.8, -0.78],
  lit: [1.08, 1.07, 1.01],
  shade: [0.56, 0.58, 0.76],
  spriteShade: [0.74, 0.76, 0.88],
  turnedAway: 0.5,
  softness: 0.07,
  ink: 0.72,
  outline: 0.6,
};
