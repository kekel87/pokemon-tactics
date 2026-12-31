import type { BoardGlow } from "./lens-look.js";

type Tint = readonly [number, number, number];

/** A sun that stays put over the map: lit faces, faces in the shade, and the shadows it throws. */
export interface DaylightLook {
  /** Where the sun stands, seen from the middle of the map (x, up, z). */
  readonly sun: readonly [number, number, number];
  /** What a colour becomes in the sun, and in the shade. */
  readonly lit: Tint;
  readonly shade: Tint;
  /** The same for the Pokémon and the trainers, who must stay easy to read. */
  readonly spriteLit: Tint;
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
  /** Colour the scenery fades to, away from the board, which stays clear; it fills the sky too. */
  readonly haze?: Tint;
  /** What the lamps, the lava and the attacks add to it. */
  readonly glow: BoardGlow;
}

/** On trial (TACHE-62), after Final Fantasy Tactics: The Ivalice Chronicles. */
export const DAYLIGHT_LOOK: DaylightLook = {
  sun: [0.62, 0.8, -0.78],
  lit: [1.13, 1.08, 0.96],
  shade: [0.54, 0.58, 0.8],
  spriteLit: [1, 1, 1],
  spriteShade: [0.74, 0.76, 0.88],
  turnedAway: 0.5,
  softness: 0.07,
  ink: 0.72,
  outline: 0.6,
  glow: { ambient: [1, 1, 1], lights: 0.6, areLampsLit: false },
};

/** The same, the scenery fading in the distance. */
export const HAZY_DAY_LOOK: DaylightLook = { ...DAYLIGHT_LOOK, haze: [0.72, 0.84, 0.92] };

/** The same board under the moon, its lamps lit. */
export const NIGHT_LOOK: DaylightLook = {
  sun: DAYLIGHT_LOOK.sun,
  lit: [0.58, 0.66, 0.96],
  shade: [0.3, 0.34, 0.62],
  spriteShade: [0.56, 0.6, 0.82],
  spriteLit: [0.74, 0.8, 1],
  turnedAway: 0.4,
  softness: 0.09,
  ink: 0.72,
  outline: 0.6,
  glow: { ambient: [1, 1, 1], lights: 0.8, areLampsLit: true },
};

export const HAZY_NIGHT_LOOK: DaylightLook = { ...NIGHT_LOOK, haze: [0.1, 0.13, 0.27] };

/** What a battle looks like at each time of the day it can be fought. */
export const MOMENT_LOOKS = { day: HAZY_DAY_LOOK, night: HAZY_NIGHT_LOOK } as const;
