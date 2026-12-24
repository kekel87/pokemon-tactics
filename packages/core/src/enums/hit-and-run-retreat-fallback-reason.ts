export const HitAndRunRetreatFallbackReason = {
  Miss: "miss",
  /** The hit was blocked, or Dernier Mot lowered nothing: its user stays. */
  NoEffect: "no-effect",
  Invalid: "invalid",
  Missing: "missing",
} as const;

export type HitAndRunRetreatFallbackReason =
  (typeof HitAndRunRetreatFallbackReason)[keyof typeof HitAndRunRetreatFallbackReason];
