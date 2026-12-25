export const StatusType = {
  Burned: "burned",
  Paralyzed: "paralyzed",
  Poisoned: "poisoned",
  BadlyPoisoned: "badly_poisoned",
  Frozen: "frozen",
  Asleep: "asleep",
  Confused: "confused",
  Seeded: "seeded",
  Trapped: "trapped",
  Intimidated: "intimidated",
  Infatuated: "infatuated",
  LockedOn: "locked-on",
  Roosted: "roosted",
  Flinch: "flinch",
  Taunted: "taunted",
  Disabled: "disabled",
  Encored: "encored",
  /** Charge volatile: the user's next Electric move is doubled (B3). */
  Charged: "charged",
  /** Ingrain volatile (B2): heals 1/8 HP/turn if the mon did not move; grounds it. Persistent. */
  Ingrain: "ingrain",
  /** Aqua Ring volatile (B2): heals 1/16 HP/turn unconditionally. Persistent. */
  AquaRing: "aqua-ring",
  /**
   * Imprison ("Possessif") volatile: persistent on the caster (no timer). While alive, enemies
   * cannot use any move the caster also knows. Dies with the caster (handleKo clears volatiles).
   */
  Imprisoning: "imprisoning",
  /** Heal Block ("Anti-Soin") volatile: 2 turns, blocks using heal moves and receiving any heal. */
  HealBlocked: "heal-blocked",
  /** Exécu-Son (throat-chop) volatile: 2 turns without sound moves. */
  SoundBlocked: "sound-blocked",
  /**
   * Lien du Destin (destiny-bond) volatile: set on the caster until its next turn. If the caster is
   * KO'd while it holds, the Pokémon that dealt the killing blow faints too.
   */
  DestinyBond: "destiny-bond",
  /**
   * Rancune (grudge) volatile: set on the caster until its next turn. If the caster is KO'd by a move,
   * that move is permanently locked (unusable) on its attacker for the rest of the battle.
   */
  Grudge: "grudge",
  /**
   * Malédiction (curse, plan 154) DoT volatile posted by a Ghost caster. Persistent (`remainingTurns
   * -1`), inflicts `damagePerTurn` (25% max HP) each end-turn via `cursed-tick-handler`. Not position-
   * linked — the source may die/leave without breaking it (fire-and-forget, distinct from Vampigraine).
   */
  Cursed: "cursed",
  /** Tourmente (torment): the mon cannot pick twice in a row the same move. Persistent. */
  Tormented: "tormented",
  /** Clairvoyance (foresight): Ghost immunities and evasion boosts are ignored. Persistent. */
  Identified: "identified",
  /** Lévikinésie (telekinesis): floats and gets hit by everything but one-hit KOs. 3 turns. */
  Telekinesis: "telekinesis",
  /** Électrisation (electrify): every move of the holder is Electric until the end of its next turn. */
  Electrified: "electrified",
  /** Plasma Punch (plasma-fists): Normal moves cast within 3 tiles of the holder turn Electric. */
  IonDeluge: "ion-deluge",
  /** Frénésie (rage): Attack +1 on every hit taken, until the user's next turn. */
  Raging: "raging",
  /** Reflet Magik (magic-coat): reflectable status moves bounce, until the user's next turn. */
  MagicCoat: "magic-coat",
  /** Saisie (snatch): steals the next snatchable move of a close enemy, until the user's next turn. */
  Snatching: "snatching",
  /** Bombe au Sirop (syrup-bomb): Speed -1 at the end of each of the holder's 3 next turns. Dies with its source. */
  SyrupCovered: "syrup-covered",
  /**
   * Salaison (salt-cure): loses HP at the end of each turn, twice as much for Water and Steel. Until
   * it or its caster faints, or its caster salts another.
   */
  Salted: "salted",
  /** Charge Glaive (glaive-rush): hit for sure and for double damage, until the user's next turn. */
  Exposed: "exposed",
} as const;

export type StatusType = (typeof StatusType)[keyof typeof StatusType];
