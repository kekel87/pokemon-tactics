export const DefensiveKind = {
  Protect: "protect",
  Detect: "detect",
  /** Pico-Défense (spiky-shield): Abri that hurts whoever hits it with contact. */
  SpikyShield: "spiky_shield",
  /** Bouclier Royal (kings-shield): stops attacks alone, and lowers the Attack of whoever touches it. */
  KingsShield: "kings_shield",
  /** Blockhaus (baneful-bunker): Abri that poisons whoever hits it with contact. */
  BanefulBunker: "baneful_bunker",
  /** Blocage (obstruct): stops attacks alone, and lowers the Defense of whoever touches it. */
  Obstruct: "obstruct",
  /** Piège de Fil (silk-trap): stops attacks alone, and slows whoever touches it. */
  SilkTrap: "silk_trap",
  /** Rempart Brûlant (burning-bulwark): stops attacks alone, and burns whoever touches it. */
  BurningBulwark: "burning_bulwark",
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
