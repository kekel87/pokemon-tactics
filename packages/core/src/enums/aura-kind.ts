export const AuraKind = {
  Reflect: "reflect",
  LightScreen: "light-screen",
  Mist: "mist",
  Safeguard: "safeguard",
  /** Voile Aurore (aurora-veil): halves physical and special damage at once. */
  AuroraVeil: "aurora-veil",
} as const;

export type AuraKind = (typeof AuraKind)[keyof typeof AuraKind];
