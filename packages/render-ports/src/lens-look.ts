/** The 2D-HD look laid over the finished picture. Each amount goes from 0 (none) to 1. */
export interface LensLook {
  /** Blur at the top and bottom of the screen, as a photograph of a model. */
  readonly blur: number;
  /** Halo around what shines. */
  readonly glow: number;
  /** Darkness in the corners. */
  readonly corners: number;
  /** Warm lights and cool shadows. */
  readonly warmth: number;
}

/** Two strengths to compare, not chosen yet (TACHE-62). */
export const LENS_LOOKS = {
  light: { blur: 0.55, glow: 0.35, corners: 0.22, warmth: 0.4 },
  strong: { blur: 1, glow: 0.8, corners: 0.42, warmth: 0.9 },
} as const satisfies Record<string, LensLook>;
