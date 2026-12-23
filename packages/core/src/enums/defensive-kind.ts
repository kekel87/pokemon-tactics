export const DefensiveKind = {
  Protect: "protect",
  Detect: "detect",
  /** Pico-Défense (spiky-shield): Abri that hurts whoever hits it with contact. */
  SpikyShield: "spiky_shield",
  WideGuard: "wide_guard",
  /** Vigilance (crafty-shield): stops the status moves of the other camp, for its allies too. */
  CraftyShield: "crafty_shield",
  QuickGuard: "quick_guard",
  Counter: "counter",
  MirrorCoat: "mirror_coat",
  MetalBurst: "metal_burst",
  Endure: "endure",
} as const;

export type DefensiveKind = (typeof DefensiveKind)[keyof typeof DefensiveKind];
