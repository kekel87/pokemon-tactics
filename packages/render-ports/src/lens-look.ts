/** The 2D-HD look: a dimmer board that its lamps, lava and attacks light, seen through a lens. */
export interface LensLook {
  /** Light of the board away from any lamp, for each colour (1 = as drawn). */
  readonly ambient: readonly [number, number, number];
  /** Strength of the lamps, the lava and the attacks. */
  readonly lights: number;
  /** Blur at the top and bottom of the screen, as a photograph of a model (0 to 1). */
  readonly blur: number;
  /** Halo around what shines (0 to 1). */
  readonly glow: number;
  /** Darkness in the corners (0 to 1). */
  readonly corners: number;
}

/** Two strengths to compare, not chosen yet (TACHE-62). */
export const LENS_LOOKS = {
  light: { ambient: [0.9, 0.9, 0.95], lights: 0.8, blur: 0.5, glow: 0.45, corners: 0.15 },
  strong: { ambient: [0.58, 0.62, 0.8], lights: 1.25, blur: 0.8, glow: 0.8, corners: 0.3 },
} as const satisfies Record<string, LensLook>;
